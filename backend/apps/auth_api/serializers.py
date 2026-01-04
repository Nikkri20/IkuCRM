from rest_framework import serializers


class AuthBootstrapSerializer(serializers.Serializer):
    demoEmail = serializers.EmailField()
    demoPassword = serializers.CharField()
    codeLength = serializers.IntegerField(min_value=4, max_value=8)


class RequestLoginCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(min_length=1, max_length=128)


class VerifyLoginCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r"^\d{6}$")


class AuthStatusSerializer(serializers.Serializer):
    ok = serializers.BooleanField()
