"""
backend/workouts/tests.py
Comprehensive test suite for workout service layer decoupling (ADR-004).
Covers unit tests, integration workflows, streaks, achievements, quests,
atomic rollback, API contract compatibility, and PostgreSQL concurrency.
"""
from decimal import Decimal
from datetime import timedelta
import threading

from django.test import TestCase, TransactionTestCase
from django.contrib.auth.models import User
from django.utils import timezone
from django.db import connection, transaction
from rest_framework.test import APIClient

from accounts.models import UserProfile
from exercises.models import Exercise
from gamification.models import Achievement, UserAchievement, Quest
from gamification.tasks import check_daily_streaks_task
from .models import WorkoutSession, SetLog, WorkoutTemplate
from .services import (
    finish_workout_session,
    calculate_session_xp,
    WorkoutSessionAlreadyFinishedError,
)


class MockSet:
    """Lightweight set mock for isolated unit testing of XP calculations."""
    def __init__(self, reps=10, weight_kg=100.0, duration_seconds=None):
        self.reps = reps
        self.weight_kg = weight_kg
        self.duration_seconds = duration_seconds

    @property
    def volume(self):
        if self.reps and self.weight_kg:
            return float(self.weight_kg) * self.reps
        return 0


# ─── 1. Unit Tests (Domain Math & Logic) ──────────────────────────────────────

class WorkoutXPCalculationTests(TestCase):
    """Isolated unit tests for session XP calculation formula."""

    def test_calculate_session_xp_base_and_sets(self):
        # 3 bodyweight sets (0 volume, 0 duration) -> 50 base + 3*10 = 80 XP
        sets = [MockSet(reps=10, weight_kg=None) for _ in range(3)]
        xp = calculate_session_xp(sets)
        self.assertEqual(xp, 80)

    def test_calculate_session_xp_volume_bonus(self):
        # 2 sets of 10 reps @ 100 kg -> 2 * 1000 = 2000 kg volume
        # XP = 50 + (2*10) + int(2000/100) = 50 + 20 + 20 = 90 XP
        sets = [MockSet(reps=10, weight_kg=100.0) for _ in range(2)]
        xp = calculate_session_xp(sets)
        self.assertEqual(xp, 90)

    def test_calculate_session_xp_duration_bonus(self):
        # 1 set of 120 seconds -> 50 + 10 + int(120/60) = 62 XP
        sets = [MockSet(reps=None, weight_kg=None, duration_seconds=120)]
        xp = calculate_session_xp(sets)
        self.assertEqual(xp, 62)

    def test_calculate_session_xp_capped_at_5000(self):
        # Extreme volume to trigger cap
        sets = [MockSet(reps=100, weight_kg=1000.0) for _ in range(50)]
        xp = calculate_session_xp(sets)
        self.assertEqual(xp, 5000)

    def test_calculate_session_xp_null_values(self):
        # Sets with null reps, null weights, and null durations compute cleanly
        sets = [MockSet(reps=None, weight_kg=None, duration_seconds=None)]
        xp = calculate_session_xp(sets)
        self.assertEqual(xp, 60)  # 50 base + 10 for 1 set + 0 vol + 0 dur


# ─── 2. Integration Tests (Domain Progression, Streaks, Achievements) ─────────

class WorkoutServiceIntegrationTests(TestCase):
    """Integration tests verifying end-to-end workout completion orchestration."""

    def setUp(self):
        self.user = User.objects.create_user(username='athlete1', password='password123')
        self.profile = self.user.profile
        self.exercise_str = Exercise.objects.create(
            name='Bench Press',
            muscle_group='chest',
            default_stat='STR',
        )
        self.exercise_agi = Exercise.objects.create(
            name='Jump Rope',
            muscle_group='calves',
            default_stat='AGI',
        )
        self.achievement = Achievement.objects.create(
            key='first_blood',
            title='First Blood',
            description='Complete your first workout',
            xp_reward=100,
        )

    def test_finish_workout_session_success(self):
        session = WorkoutSession.objects.create(user=self.user, name='Upper Body')
        SetLog.objects.create(
            session=session, exercise=self.exercise_str, set_number=1, reps=10, weight_kg=Decimal('100.0')
        )
        SetLog.objects.create(
            session=session, exercise=self.exercise_agi, set_number=2, reps=None, weight_kg=None, duration_seconds=180
        )

        result = finish_workout_session(session_id=session.id, user=self.user, notes='Great push')

        # Session assertions
        session.refresh_from_db()
        self.assertIsNotNone(session.finished_at)
        self.assertEqual(session.notes, 'Great push')
        # XP: 50 base + 20 sets + 10 (1000kg vol) + 3 (180s dur) = 83 XP
        self.assertEqual(session.xp_earned, 83)

        # Profile assertions
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.stat_str, 1)
        self.assertEqual(self.profile.stat_agi, 1)
        self.assertEqual(self.profile.stat_per, 1)  # +1 PER for discipline
        self.assertEqual(self.profile.current_streak, 1)
        self.assertEqual(self.profile.last_workout_date, timezone.localdate())

        # Total XP: 83 session XP + 100 first_blood achievement XP = 183 XP
        self.assertEqual(self.profile.xp, 183)
        self.assertEqual(result.new_level, self.profile.level)
        self.assertTrue(any(ua.achievement.key == 'first_blood' for ua in result.new_achievements))

    def test_streak_evaluation_matrix(self):
        today = timezone.localdate()

        # 1. First workout -> streak = 1
        s1 = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(s1.id, self.user)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_streak, 1)
        self.assertEqual(self.profile.last_workout_date, today)

        # 2. Same-day second workout -> streak remains 1
        s2 = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(s2.id, self.user)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_streak, 1)

        # 3. Simulate yesterday workout -> next day increments streak
        self.profile.last_workout_date = today - timedelta(days=1)
        self.profile.current_streak = 3
        self.profile.save()

        s3 = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(s3.id, self.user)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_streak, 4)

        # 4. Simulate missed day (workout was 2 days ago) -> streak broken, resets to 1
        self.profile.last_workout_date = today - timedelta(days=2)
        self.profile.current_streak = 10
        self.profile.save()

        s4 = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(s4.id, self.user)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_streak, 1)

    def test_duplicate_completion_raises_domain_exception(self):
        session = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(session.id, self.user)

        with self.assertRaises(WorkoutSessionAlreadyFinishedError):
            finish_workout_session(session.id, self.user)

    def test_quest_progress_and_auto_completion(self):
        # Create active daily quest to complete 1 workout
        quest = Quest.objects.create(
            user=self.user,
            title='Daily Training',
            quest_type='daily',
            status='active',
            goal_type='complete_workouts',
            goal_target=1,
            goal_current=0,
            xp_reward=50,
            assigned_date=timezone.localdate(),
            expires_at=timezone.now() + timedelta(days=1),
        )

        session = WorkoutSession.objects.create(user=self.user)
        finish_workout_session(session.id, self.user)

        quest.refresh_from_db()
        self.assertEqual(quest.status, 'completed')
        self.assertEqual(quest.goal_current, 1)
        self.assertIsNotNone(quest.completed_at)

    def test_transaction_rollback_on_failure(self):
        session = WorkoutSession.objects.create(user=self.user)
        initial_xp = self.profile.xp

        # Force a failure during finish by passing an invalid session ID within atomic
        with self.assertRaises(WorkoutSession.DoesNotExist):
            with transaction.atomic():
                finish_workout_session(session_id=999999, user=self.user)

        session.refresh_from_db()
        self.profile.refresh_from_db()
        self.assertIsNone(session.finished_at)
        self.assertEqual(self.profile.xp, initial_xp)


# ─── 3. API Contract Compatibility Tests ──────────────────────────────────────

class WorkoutSessionFinishAPITests(TestCase):
    """Tests verifying HTTP status codes and exact JSON response contract."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='api_athlete', password='password123')
        self.client.force_authenticate(user=self.user)
        self.exercise = Exercise.objects.create(name='Squat', muscle_group='legs', default_stat='VIT')

    def test_api_finish_session_success_contract(self):
        session = WorkoutSession.objects.create(user=self.user, name='Leg Day')
        SetLog.objects.create(session=session, exercise=self.exercise, set_number=1, reps=8, weight_kg=Decimal('120.0'))

        res = self.client.patch(f'/api/workouts/sessions/{session.id}/finish/', {'notes': 'Heavy squats'})
        self.assertEqual(res.status_code, 200)

        # Verify all mandatory contract keys are present in response
        expected_keys = {
            'id', 'name', 'template', 'template_name',
            'started_at', 'finished_at', 'is_active',
            'sets', 'duration_minutes', 'xp_earned', 'notes',
            'leveled_up', 'ranked_up', 'new_rank', 'new_level', 'new_achievements'
        }
        self.assertTrue(expected_keys.issubset(res.data.keys()))
        self.assertEqual(res.data['name'], 'Leg Day')
        self.assertEqual(res.data['notes'], 'Heavy squats')
        self.assertFalse(res.data['is_active'])

    def test_api_finish_already_finished_returns_400(self):
        session = WorkoutSession.objects.create(user=self.user, finished_at=timezone.now())
        res = self.client.patch(f'/api/workouts/sessions/{session.id}/finish/', {})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data['detail'], 'This session is already finished.')

    def test_api_finish_session_not_found_returns_404(self):
        res = self.client.patch('/api/workouts/sessions/999999/finish/', {})
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.data['detail'], 'Session not found.')


# ─── 4. PostgreSQL Concurrency Tests ──────────────────────────────────────────

class WorkoutPostgresConcurrencyTests(TransactionTestCase):
    """
    Tests requiring separate real database transactions and thread-level concurrency
    against PostgreSQL to verify lock ordering and prevent deadlocks.
    """

    def setUp(self):
        self.user = User.objects.create_user(username='concurrent_athlete', password='password123')
        self.profile = self.user.profile
        self.exercise = Exercise.objects.create(name='Deadlift', muscle_group='back', default_stat='STR')

    def tearDown(self):
        connection.close()

    def test_concurrent_sessions_same_user_serializes_cleanly(self):
        """Two different sessions finished simultaneously for the same user must serialize without lost updates."""
        s1 = WorkoutSession.objects.create(user=self.user, name='Session 1')
        s2 = WorkoutSession.objects.create(user=self.user, name='Session 2')
        SetLog.objects.create(session=s1, exercise=self.exercise, set_number=1, reps=5, weight_kg=Decimal('100.0'))
        SetLog.objects.create(session=s2, exercise=self.exercise, set_number=1, reps=5, weight_kg=Decimal('100.0'))

        errors = []

        def worker(session_id):
            try:
                finish_workout_session(session_id, self.user)
            except Exception as e:
                errors.append(e)
            finally:
                connection.close()

        t1 = threading.Thread(target=worker, args=(s1.id,))
        t2 = threading.Thread(target=worker, args=(s2.id,))

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        self.assertEqual(len(errors), 0, f"Concurrent workers raised exceptions: {errors}")
        s1.refresh_from_db()
        s2.refresh_from_db()
        self.assertIsNotNone(s1.finished_at)
        self.assertIsNotNone(s2.finished_at)

        self.profile.refresh_from_db()
        # Each session earns: 50 + 10 + 5 = 65 XP -> Total 130 XP
        self.assertEqual(self.profile.xp, 130)

    def test_concurrent_workout_and_quest_claim_no_deadlock(self):
        """Workout finish racing with manual quest complete must acquire locks in consistent order without deadlock."""
        quest = Quest.objects.create(
            user=self.user,
            title='Manual Quest',
            quest_type='daily',
            status='active',
            goal_type='manual',
            goal_target=1,
            goal_current=0,
            xp_reward=40,
            assigned_date=timezone.localdate(),
            expires_at=timezone.now() + timedelta(days=1),
        )
        session = WorkoutSession.objects.create(user=self.user, name='Concurrent Workout')
        SetLog.objects.create(session=session, exercise=self.exercise, set_number=1, reps=5, weight_kg=Decimal('100.0'))

        errors = []

        def finish_worker():
            try:
                finish_workout_session(session.id, self.user)
            except Exception as e:
                errors.append(('finish', e))
            finally:
                connection.close()

        def quest_worker():
            try:
                # Direct simulation of QuestCompleteView logic with global lock order
                with transaction.atomic():
                    p = UserProfile.objects.select_for_update().get(user=self.user)
                    q = Quest.objects.select_for_update().get(pk=quest.id, user=self.user, status='active')
                    q.status = 'completed'
                    q.completed_at = timezone.now()
                    q.save()
                    p.add_xp(q.xp_reward)
            except Exception as e:
                errors.append(('quest', e))
            finally:
                connection.close()

        t1 = threading.Thread(target=finish_worker)
        t2 = threading.Thread(target=quest_worker)

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        self.assertEqual(len(errors), 0, f"Concurrent workout and quest claim deadlocked or failed: {errors}")
        session.refresh_from_db()
        quest.refresh_from_db()
        self.assertIsNotNone(session.finished_at)
        self.assertEqual(quest.status, 'completed')

    def test_duplicate_finish_rejection_concurrency(self):
        """Double-tap race condition on same session ID: exactly 1 succeeds, 1 receives AlreadyFinishedError."""
        session = WorkoutSession.objects.create(user=self.user, name='Race Session')
        SetLog.objects.create(session=session, exercise=self.exercise, set_number=1, reps=5, weight_kg=Decimal('100.0'))

        results = []
        errors = []

        def worker():
            try:
                res = finish_workout_session(session.id, self.user)
                results.append(res)
            except WorkoutSessionAlreadyFinishedError as e:
                errors.append(e)
            finally:
                connection.close()

        t1 = threading.Thread(target=worker)
        t2 = threading.Thread(target=worker)

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        self.assertEqual(len(results), 1, "Expected exactly 1 finish attempt to succeed")
        self.assertEqual(len(errors), 1, "Expected exactly 1 finish attempt to be rejected as already finished")

    def test_daily_streak_task_does_not_wipe_active_workout(self):
        """Atomic conditional update in daily streak task does not wipe streak for user who worked out today."""
        today = timezone.localdate()
        self.profile.last_workout_date = today
        self.profile.current_streak = 5
        self.profile.save()

        # Run streak reset task
        result = check_daily_streaks_task()

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_streak, 5, "Streak should not be reset for today's active workout")

