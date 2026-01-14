from rest_framework import serializers
from drf_yasg.utils import swagger_auto_schema
from .models import Party, Address


class AddressSerializer(serializers.ModelSerializer):
    """Serializer for Address model"""
    
    class Meta:
        model = Address
        fields = "__all__"


class PartyListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views"""
    balance_status = serializers.SerializerMethodField()
    address = AddressSerializer(read_only=True)
    billing_address = AddressSerializer(read_only=True)

    class Meta:
        model = Party
        fields = '__all__'
    
    def get_balance_status(self, obj):
        if obj.balance > 0:
            return f"To Receive"
        elif obj.balance < 0:
            return f"To Pay"
        return "Balanced"


class PartyWriteSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating parties (write operations only)"""
    # Support nested address objects for write operations
    address_data = AddressSerializer(
        source='address',
        required=False,
        allow_null=True,
    )
    billing_address_data = AddressSerializer(
        source='billing_address',
        required=False,
        allow_null=True,
    )
    
    # Explicitly define decimal fields to ensure proper type in Swagger
    credit_limit = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        default=0,
        coerce_to_string=False  # This is key for drf-yasg to show as number
    )
    opening_balance = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        default=0,
        coerce_to_string=False  # This is key for drf-yasg to show as number
    )
    
    class Meta:
        model = Party
        fields = [
            'id', 'name', 'contact_no', 'email', 'gstin',
            'credit_limit', 'opening_balance',
            'address_data', 'billing_address_data',
            'balance', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'balance', 'created_at', 'updated_at']
    
    def validate_credit_limit(self, value):
        """Convert empty string to default for credit_limit"""
        if value == '' or value is None:
            return 0
        return value
    
    def validate_opening_balance(self, value):
        """Convert empty string to default for opening_balance"""
        if value == '' or value is None:
            return 0
        return value
    
    def validate(self, attrs):
        """Clean up empty string values for decimals"""
        if 'credit_limit' in attrs and attrs['credit_limit'] == '':
            attrs['credit_limit'] = 0
        if 'opening_balance' in attrs and attrs['opening_balance'] == '':
            attrs['opening_balance'] = 0
        return attrs
    
    def create(self, validated_data):
        # Extract nested address data if provided
        address_data = validated_data.pop('address', None) if isinstance(validated_data.get('address'), dict) else None
        billing_address_data = validated_data.pop('billing_address', None) if isinstance(validated_data.get('billing_address'), dict) else None
        
        # Create addresses if nested data was provided
        if address_data:
            address = Address.objects.create(**address_data)
            validated_data['address'] = address
        
        if billing_address_data:
            billing_address = Address.objects.create(**billing_address_data)
            validated_data['billing_address'] = billing_address
        
        # Create party
        party = Party.objects.create(**validated_data)
        return party
    
    def update(self, instance, validated_data):
        # Extract nested address data if provided
        address_data = validated_data.pop('address', None) if isinstance(validated_data.get('address'), dict) else None
        billing_address_data = validated_data.pop('billing_address', None) if isinstance(validated_data.get('billing_address'), dict) else None
        
        # Update or create addresses if nested data was provided
        if address_data:
            if instance.address:
                for key, value in address_data.items():
                    setattr(instance.address, key, value)
                instance.address.save()
            else:
                address = Address.objects.create(**address_data)
                instance.address = address
        
        if billing_address_data:
            if instance.billing_address:
                for key, value in billing_address_data.items():
                    setattr(instance.billing_address, key, value)
                instance.billing_address.save()
            else:
                billing_address = Address.objects.create(**billing_address_data)
                instance.billing_address = billing_address
        
        # Update party fields
        for key, value in validated_data.items():
            setattr(instance, key, value)
        instance.save()
        
        return instance


class PartySerializer(serializers.ModelSerializer):
    """Serializer for Party details (read operations with full nested addresses)"""    
    # For reading, show the full address objects (explicitly exclude from fields list to prevent appearing in POST)
    address = AddressSerializer(read_only=True)
    billing_address = AddressSerializer(read_only=True)
    
    # balance_status = serializers.SerializerMethodField()
    transaction_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Party
        fields = '__all__'    

    def get_balance_status(self, obj):
        if obj.balance > 0:
            return {"status": "receivable", "amount": float(obj.balance), "message": f"To Receive: ₹{obj.balance}"}
        elif obj.balance < 0:
            return {"status": "payable", "amount": float(abs(obj.balance)), "message": f"To Pay: ₹{abs(obj.balance)}"}
        return {"status": "balanced", "amount": 0.0, "message": "Balanced"}
    
    def get_transaction_count(self, obj):
        return obj.transactions.filter(is_deleted=False).count()


class BulkPartySerializer(serializers.Serializer):
    """Serializer for bulk create/update operations on parties"""
    parties = serializers.ListField(
        child=PartyWriteSerializer(),
        allow_empty=False,
        help_text="List of party objects to create or update"
    )

    def validate_parties(self, value):
        """Validate that parties list is not empty"""
        if not value:
            raise serializers.ValidationError("Parties list cannot be empty")
        return value

    def create(self, validated_data):
        """Process bulk create/update for parties"""
        parties_data = validated_data.get('parties', [])
        results = []
        created_count = 0
        updated_count = 0
        failed_count = 0

        for idx, party_data in enumerate(parties_data):
            try:
                # Check if party exists by name (case-insensitive)
                party_name = party_data.get('name')

                if not party_name:
                    failed_count += 1
                    results.append({
                        'status': 'error',
                        'index': idx,
                        'errors': {'name': ['This field is required']},
                        'data': party_data
                    })
                    continue

                # Look up existing party by name (case-insensitive)
                from django.db.models.functions import Lower
                existing_party = Party.objects.filter(name__iexact=party_name).first()

                if existing_party:
                    # Update existing party
                    # party_data is already validated by the child serializer
                    serializer = PartyWriteSerializer()
                    try:
                        party = serializer.update(existing_party, party_data)
                        updated_count += 1
                        results.append({
                            'status': 'updated',
                            'index': idx,
                            'data': PartySerializer(party).data
                        })
                    except Exception as e:
                        failed_count += 1
                        results.append({
                            'status': 'error',
                            'index': idx,
                            'errors': {'detail': str(e)},
                            'data': party_data
                        })
                else:
                    # Create new party
                    # party_data is already validated by the child serializer
                    serializer = PartyWriteSerializer()
                    try:
                        party = serializer.create(party_data)
                        created_count += 1
                        results.append({
                            'status': 'created',
                            'index': idx,
                            'data': PartySerializer(party).data
                        })
                    except Exception as e:
                        failed_count += 1
                        results.append({
                            'status': 'error',
                            'index': idx,
                            'errors': {'detail': str(e)},
                            'data': party_data
                        })

            except Exception as e:
                failed_count += 1
                results.append({
                    'status': 'error',
                    'index': idx,
                    'errors': {'detail': str(e)},
                    'data': party_data
                })

        return {
            'created': created_count,
            'updated': updated_count,
            'failed': failed_count,
            'results': results
        }

