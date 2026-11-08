from decimal import Decimal
from rest_framework import serializers

from .models import WorkoutTemplate, TemplateExercise, WorkoutSession, SetLog
from exercises.serializers import ExerciseSerializer


# ─── Template serializers ───────────────────────────────────────────────────

class TemplateExerciseSerializer(serializers.ModelSerializer):
    """Nested serializer for exercises within a template."""
    exercise_detail = ExerciseSerializer(source='exercise', read_only=True)

    class Meta:
        model = TemplateExercise
        fields = ['id', 'exercise', 'exercise_detail', 'target_sets', 'target_reps', 'order']


class WorkoutTemplateListSerializer(serializers.ModelSerializer):
    """Compact template serializer for list views."""
    exercise_count = serializers.IntegerField(source='template_exercises.count', read_only=True)

    class Meta:
        model = WorkoutTemplate
        fields = ['id', 'name', 'exercise_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class WorkoutTemplateDetailSerializer(serializers.ModelSerializer):
    """Full template serializer with nested exercises for detail/create/update."""
    template_exercises = TemplateExerciseSerializer(many=True)

    class Meta:
        model = WorkoutTemplate
        fields = ['id', 'name', 'template_exercises', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def create(self, validated_data):
        exercises_data = validated_data.pop('template_exercises')
        template = WorkoutTemplate.objects.create(**validated_data)
        for idx, ex_data in enumerate(exercises_data):
            TemplateExercise.objects.create(
                template=template,
                order=ex_data.get('order', idx),
                **{k: v for k, v in ex_data.items() if k != 'order'}
            )
        return template

    def update(self, instance, validated_data):
        exercises_data = validated_data.pop('template_exercises', None)
        instance.name = validated_data.get('name', instance.name)
        instance.save()

        if exercises_data is not None:
            # Replace all exercises (simpler than diffing for MVP)
            instance.template_exercises.all().delete()
            for idx, ex_data in enumerate(exercises_data):
                TemplateExercise.objects.create(
                    template=instance,
                    order=ex_data.get('order', idx),
                    **{k: v for k, v in ex_data.items() if k != 'order'}
                )
        return instance


# ─── Set Log serializers ────────────────────────────────────────────────────

class SetLogSerializer(serializers.ModelSerializer):
    """Serializer for individual set logs."""
    exercise_name = serializers.CharField(source='exercise.name', read_only=True)
    exercise_stat = serializers.CharField(source='exercise.default_stat', read_only=True)

    class Meta:
        model = SetLog
        fields = [
            'id', 'exercise', 'exercise_name', 'exercise_stat',
            'set_number', 'reps', 'weight_kg', 'duration_seconds', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class SetLogCreateSerializer(serializers.ModelSerializer):
    """Write serializer for creating a set log within a session."""

    reps = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=500)
    weight_kg = serializers.DecimalField(
        required=False, allow_null=True, max_digits=7, decimal_places=2, min_value=Decimal('0'), max_value=Decimal('1000')
    )
    duration_seconds = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=86400)
    set_number = serializers.IntegerField(min_value=1, max_value=100)

    class Meta:
        model = SetLog
        fields = ['exercise', 'set_number', 'reps', 'weight_kg', 'duration_seconds']


# ─── Session serializers ────────────────────────────────────────────────────

class WorkoutSessionListSerializer(serializers.ModelSerializer):
    """Compact session serializer for list views."""
    set_count = serializers.IntegerField(source='sets.count', read_only=True)
    duration_minutes = serializers.IntegerField(read_only=True)
    template_name = serializers.CharField(source='template.name', read_only=True, default=None)

    class Meta:
        model = WorkoutSession
        fields = [
            'id', 'name', 'template', 'template_name',
            'started_at', 'finished_at', 'is_active',
            'set_count', 'duration_minutes', 'xp_earned', 'notes',
        ]


class WorkoutSessionDetailSerializer(serializers.ModelSerializer):
    """Full session serializer with nested set logs."""
    sets = SetLogSerializer(many=True, read_only=True)
    duration_minutes = serializers.IntegerField(read_only=True)
    template_name = serializers.CharField(source='template.name', read_only=True, default=None)

    class Meta:
        model = WorkoutSession
        fields = [
            'id', 'name', 'template', 'template_name',
            'started_at', 'finished_at', 'is_active',
            'sets', 'duration_minutes', 'xp_earned', 'notes',
        ]


class WorkoutSessionCreateSerializer(serializers.ModelSerializer):
    """Write serializer for starting a new session."""

    class Meta:
        model = WorkoutSession
        fields = ['name', 'template', 'notes']

    def validate_template(self, value):
        if value and value.user != self.context['request'].user:
            raise serializers.ValidationError("You can only use your own templates.")
        return value


class WorkoutSessionFinishSerializer(serializers.Serializer):
    """Validation serializer for finishing a workout session."""
    notes = serializers.CharField(required=False, allow_blank=True)
