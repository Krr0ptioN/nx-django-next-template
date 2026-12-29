from rest_framework import serializers


class ItemSummarySerializer(serializers.Serializer):
    id = serializers.CharField()
    title = serializers.CharField()
