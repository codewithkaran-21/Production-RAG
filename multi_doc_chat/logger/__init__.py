from .custom_logger import CustomnLogger as _CustomLogger

# Backward compatibility
try:
    from .custom_logger import CustomnLogger
except Exception:
    CustomnLogger = _CustomLogger

# ---- GLOBAL LOGGER (SAFE) ----
_GLOBAL_LOGGER_FACTORY = CustomnLogger()
GLOBAL_LOGGER = _GLOBAL_LOGGER_FACTORY.get_logger("multi_doc_chat")

__all__ = ["GLOBAL_LOGGER", "CustomnLogger"]
