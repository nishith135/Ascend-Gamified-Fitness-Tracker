"""
backend/workouts/services.py
Domain service layer for workout session completion and progression orchestration.
Enforces the global lock hierarchy: UserProfile -> WorkoutSession -> Quest (ordered by id).
"""
from dataclasses import dataclass
from typing import List, Optional
from datetime import timedelta
from collections import Counter

from django.db import transaction
from django.utils import timezone

from accounts.models import UserProfile
from gamification.models import Quest, UserAchievement
from gamification.achievement_checker import check_and_unlock_achievements
from .models import WorkoutSession


class WorkoutServiceError(Exception):
    """Base exception for workout domain service errors."""
    pass


class WorkoutSessionAlreadyFinishedError(WorkoutServiceError):
    """Raised when an attempt is made to complete a session that is already finished."""
    def __init__(self, message: str = "This session is already finished."):
        super().__init__(message)
        self.message = message


@dataclass(frozen=True)
class WorkoutCompletionResult:
    """Immutable data transfer object returning the outcome of a workout session completion."""
    session: WorkoutSession
    leveled_up: bool
    ranked_up: bool
    new_rank: Optional[str]
    new_level: Optional[int]
    new_achievements: List[UserAchievement]


def calculate_session_xp(sets: list) -> int:
    """
    Calculate total XP earned for a session based on sets, volume, and duration.
    Formula: min(50 + 10*num_sets + int(volume/100) + int(duration/60), 5000)
    """
    num_sets = len(sets)
    xp = 50 + (num_sets * 10)

    total_volume = sum(s.volume for s in sets)
    xp += int(total_volume / 100)

    total_duration = sum(s.duration_seconds or 0 for s in sets)
    xp += int(total_duration / 60)

    return min(xp, 5000)


def update_quest_progress(user, sets_logged: int, profile: Optional[UserProfile] = None) -> None:
    """
    Increment progress for active quests matching workout completion and logged sets.
    Acquires Level 3 locks on matching active quests sorted deterministically by primary key.
    Passes the locked profile instance to ensure atomicity.
    """
    now = timezone.now()
    target_profile = profile if profile is not None else user.profile

    # Deterministic lock order on quests (Level 3 in global hierarchy)
    active_quests = list(
        Quest.objects.select_for_update()
        .filter(user=user, status='active', expires_at__gt=now)
        .order_by('id')
    )

    for quest in active_quests:
        if quest.goal_type == 'complete_workouts':
            quest.goal_current = min(quest.goal_current + 1, quest.goal_target)
        elif quest.goal_type == 'log_sets':
            quest.goal_current = min(quest.goal_current + sets_logged, quest.goal_target)

        if quest.is_complete:
            quest.status = 'completed'
            quest.completed_at = now
            target_profile.add_xp(quest.xp_reward)

        quest.save()


@transaction.atomic
def finish_workout_session(
    session_id: int, user, notes: Optional[str] = None
) -> WorkoutCompletionResult:
    """
    Atomically complete a workout session:
    1. Acquires Level 1 lock (UserProfile) then Level 2 lock (WorkoutSession).
    2. Validates session is active; raises WorkoutSessionAlreadyFinishedError if already finished.
    3. Loads sets and exercises in a single query; calculates XP, volume, and duration.
    4. Distributes stat points (+1 per set by exercise default_stat, +1 PER for discipline).
    5. Evaluates timezone-safe streak progression (timezone.localdate()).
    6. Snapshots initial level & rank; awards session XP.
    7. Evaluates achievements using the locked profile instance.
    8. Updates active quests using the locked profile instance.
    9. Compares final level & rank against initial snapshot to accurately determine leveled_up and ranked_up.
    10. Returns an immutable WorkoutCompletionResult.
    """
    # 1. Level 1 Lock: UserProfile
    profile = UserProfile.objects.select_for_update().get(user=user)

    # 2. Level 2 Lock: WorkoutSession
    session = WorkoutSession.objects.select_for_update().get(pk=session_id, user=user)

    # Guard against duplicate completion
    if session.finished_at is not None:
        raise WorkoutSessionAlreadyFinishedError()

    # Finalize session metadata
    session.finished_at = timezone.now()
    if notes is not None:
        session.notes = notes

    # 3. Load sets + exercises in 1 query
    sets = list(session.sets.select_related('exercise').all())
    xp = calculate_session_xp(sets)
    session.xp_earned = xp
    session.save()

    # 4. Distribute RPG attribute points
    stat_counts = Counter()
    for s in sets:
        stat_counts[s.exercise.default_stat] += 1
    for stat_name, count in stat_counts.items():
        profile.add_stat(stat_name, count)

    profile.add_stat('PER', 1)

    # 5. Timezone-safe streak calculation
    today = timezone.localdate()
    if profile.last_workout_date is None:
        profile.current_streak = 1
    elif profile.last_workout_date == today:
        pass  # Worked out today, streak unchanged
    elif profile.last_workout_date == today - timedelta(days=1):
        profile.current_streak += 1
    else:
        profile.current_streak = 1  # Streak broken, restart at 1

    profile.last_workout_date = today

    # 6. Snapshot initial state before any XP is applied
    initial_level = profile.level
    initial_rank = profile.rank

    # Award session XP
    profile.add_xp(xp)

    # 7. Evaluate achievements with explicit locked profile
    newly_unlocked = check_and_unlock_achievements(user, profile=profile)

    # 8. Update active quests with explicit locked profile
    update_quest_progress(user, len(sets), profile=profile)

    # 9. Final progression flags (compares final state against initial state)
    leveled_up = profile.level > initial_level
    ranked_up = profile.rank != initial_rank
    new_rank = profile.rank if ranked_up else None

    return WorkoutCompletionResult(
        session=session,
        leveled_up=leveled_up,
        ranked_up=ranked_up,
        new_rank=new_rank,
        new_level=profile.level,
        new_achievements=newly_unlocked,
    )

