from rest_framework import serializers
from .models import Party


class PartyListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views"""
    balance_status = serializers.SerializerMethodField()
    
    class Meta:
        model = Party
        fields = ['id', 'name', 'contact_no', 'balance', 'balance_status']
    
    def get_balance_status(self, obj):
        if obj.balance > 0:
            return f"To Receive"
        elif obj.balance < 0:
            return f"To Pay"
        return "Balanced"


class PartySerializer(serializers.ModelSerializer):
    balance_status = serializers.SerializerMethodField()
    transaction_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Party
        fields = '__all__'
        read_only_fields = ['balance', 'created_at', 'updated_at']
    
    def get_balance_status(self, obj):
        if obj.balance > 0:
            return {"status": "receivable", "amount": float(obj.balance), "message": f"To Receive: ₹{obj.balance}"}
        elif obj.balance < 0:
            return {"status": "payable", "amount": float(abs(obj.balance)), "message": f"To Pay: ₹{abs(obj.balance)}"}
        return {"status": "balanced", "amount": 0.0, "message": "Balanced"}
    
    def get_transaction_count(self, obj):
        return obj.transactions.filter(is_deleted=False).count()
