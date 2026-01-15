from rest_framework import serializers

class BaseModelSerializer(serializers.ModelSerializer):
    """
    Base serializer that provides common functionality for all model serializers.
    Features:
    1. Automatically configures DecimalFields to be more forgiving:
       - coerce_to_string=False (returns float/number in JSON)
       - required=False (unless overridden)
       - allow_null=True
       - default=0 (if not set)
    2. Handles empty strings/nulls in payload by converting them to 0 for DecimalFields.
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Dynamically configure all DecimalFields
        for field_name, field in self.fields.items():
            if isinstance(field, serializers.DecimalField):
                field.coerce_to_string = False
                if field.default == serializers.empty:
                    field.default = 0
    
    def to_internal_value(self, data):
        """Handle empty strings/nulls for all decimal fields centrally"""
        # Create a mutable copy of data if possible
        if hasattr(data, 'copy'):
            data = data.copy()
        
        # Convert empty strings or None to 0 for all decimal fields
        # Note: We need to inspect model fields if the serializer fields aren't fully populated yet in some edge cases,
        # but iterating self.fields usually works for declared fields + model fields.
        for field_name, field in self.fields.items():
            if isinstance(field, serializers.DecimalField) and field_name in data:
                value = data.get(field_name)
                if value == '' or value is None:
                    data[field_name] = 0
                    
        return super().to_internal_value(data)
