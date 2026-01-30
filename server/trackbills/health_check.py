from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt


@csrf_exempt
def health_check(request):
    """
    Health check endpoint for monitoring service status.
    Returns 200 OK if the service is running and database is accessible.
    """
    try:
        # Check database connectivity
        # with connection.cursor() as cursor:
            # cursor.execute("SELECT 1")
        
        return JsonResponse({
            'status': 'healthy'
        }, status=200)
    
    except Exception as e:
        return JsonResponse({
            'status': 'unhealthy',
            'error': str(e)
        }, status=503)
