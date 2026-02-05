
from django.utils.deprecation import MiddlewareMixin
from .tenant_utils import set_current_organization, get_current_organization
from .logging_utils import set_request_id
import logging
import time
import uuid
import json

logger = logging.getLogger(__name__)

class TenantContextCleanupMiddleware(MiddlewareMixin):
    """
    Ensures the contextvar is cleared at the end of the request
    to prevent data leaking between requests in the same thread.
    """
    def process_response(self, request, response):
        # Wipe the state clean
        set_current_organization(None)
        return response

    def process_exception(self, request, exception):
        # Ensure cleanup happens even on crashes
        set_current_organization(None)
        return None


class RequestLoggingMiddleware(MiddlewareMixin):
    """
    Logs every request with request_id, user, org, and duration.
    Also ensures request_id is set in context for all logs.
    """
    def process_request(self, request):
        request_id = str(uuid.uuid4())
        set_request_id(request_id)
        request.request_id = request_id
        request.start_time = time.time()

    def process_response(self, request, response):
        # If start_time not set (e.g. middleware load order issue), default to now
        duration = time.time() - getattr(request, 'start_time', time.time())
        
        user = getattr(request, 'user', None)
        user_id = user.id if (user and user.is_authenticated) else 'Anonymous'
        
        # Try to get org from context, or fallback to user profile if context cleared/not set
        org = get_current_organization()
        if not org and user and user.is_authenticated and hasattr(user, 'profile') and hasattr(user.profile, 'organization'):
             org = user.profile.organization
        
        org_id = org.id if org else 'None'
        
        path = request.get_full_path()
        status_code = response.status_code
        method = request.method
        
        log_data = {
            'method': method,
            'path': path,
            'status': status_code,
            'duration': f"{duration:.3f}s",
            'user': str(user),
            'org_id': str(org_id),
        }
        
        req_id = getattr(request, 'request_id', 'unknown')
        
        # Log raw JSON for easier parsing by JsonFormatter
        msg = json.dumps(log_data)
        
        if status_code >= 500:
            logger.error(msg)
        elif status_code >= 400:
            # 400s are warnings/client errors
            logger.warning(msg)
        else:
            logger.info(msg)
            
        return response
        
    def process_exception(self, request, exception):
        logger.exception(f"Unhandled Exception in API Request {getattr(request, 'request_id', 'unknown')}")
        return None
