import contextvars
import logging
import json

# Context variable to hold request ID
_request_id_ctx = contextvars.ContextVar('request_id', default=None)

def get_request_id():
    return _request_id_ctx.get()

def set_request_id(request_id):
    return _request_id_ctx.set(request_id)

class RequestIdFilter(logging.Filter):
    """
    Injects request_id into log records.
    """
    def filter(self, record):
        record.request_id = get_request_id() or '-----'
        return True

class JsonFormatter(logging.Formatter):
    """
    JSON log formatter for production/file logging.
    """
    def format(self, record):
        json_log = {
            'level': record.levelname,
            'timestamp': self.formatTime(record, self.datefmt),
            'logger': record.name,
            'request_id': getattr(record, 'request_id', '-----'),
            'path': getattr(record, 'pathname', ''),
            'line_number': getattr(record, 'lineno', 0),
        }
        
        msg = record.getMessage()
        
        # Attempt to parse message as JSON and merge if it's a dict
        try:
            if msg.strip().startswith('{'):
                json_payload = json.loads(msg)
                # Keep it as nested object under 'message' key
                json_log['message'] = json_payload
            else:
                 json_log['message'] = msg
        except (ValueError, TypeError, json.JSONDecodeError):
             json_log['message'] = msg
        
        # Include exception info if present
        if record.exc_info:
            json_log['exception'] = self.formatException(record.exc_info)
            
        return json.dumps(json_log)
