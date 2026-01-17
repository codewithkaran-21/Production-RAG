import os 
import sys 
import json 
from dotenv import load_dotenv
from multi_doc_chat.utils.config_loader import load_config
from langchain_google_genai import GoogleGenerativeAI , GoogleGenerativeAIEmbeddings , ChatGoogleGenerativeAI
from multi_doc_chat.logger import GLOBAL_LOGGER as log
from multi_doc_chat.exception.custom_exception import DocumentPortalException
from langchain_groq import ChatGroq

class ApiKeyManager:
    REQUIRED_KEYS = ["GOOGLE_API_KEY" , "GROQ_API_KEY"]
    def __init__(self):
        self.api_keys = {}
        raw = os.getenv("apikeyliveclass")

        if raw:
            try:
                parsed = json.loads(raw)

                if not isinstance(parsed , dict):
                    raise ValueError("API keys should be in key-value format")
                self.api_keys = parsed
                log.info("Loaded API Keys from ECS environment")
            except Exception as e:
                log.warning(f"Failed to parse API keys as JSOn , {e}")

        for key in self.REQUIRED_KEYS:
            if not self.api_keys.get(key):
                env_val = os.getenv(key)
                if env_val:
                    self.api_keys[key] = env_val
                    log.info(f"Loaded {key} from environment variable")
        missing = [k for k in self.REQUIRED_KEYS if not self.api_keys.get(k)]
        if missing:
            log.error(f"Missing Reqiured Keys" , missing_keys = missing)
            raise DocumentPortalException(f"Missing Required API Keys: {', '.join(missing)}")
        log.info("All required API keys loaded successfully")

    
    def get(self , key : str) -> str : 
        val = self.api_keys.get(key)
        if not val:
            raise KeyError(f"API KEY {key} not found")
        return val
    
class ModelLoader:
    """
    Loads embedding models and LLMs based on config and environment.
    """

    def __init__(self):
        if os.getenv("ENV" , "local").lower() != "production":
            load_dotenv()
            log.info("Running in LOCAL MODE")
        else:
            log.info("RUNNING IN PRODUCTION MODE")

        self.api_key_mgr = ApiKeyManager()
        self.config = load_config()
        log.info("TAML CONFIG LOADED SUCCESSFULLY")

    def load_embedding(self):
        """
        Load and return embedding model from Google Generative AI.
        """
        try:
            model_name = self.config["embedding_model"]["model_name"]
            log.info("Loading Embedding Model" , model_name = model_name)
            return GoogleGenerativeAIEmbeddings(model = model_name , 
                                                api_key= self.api_key_mgr.get("GOOGLE_API_KEY"))
        except Exception as e:
            log.error("Failed to laod embedding model")
            raise DocumentPortalException("Failed to load embedding model")
        

    def load_llm(self):
        """
        Load and return the configured LLM model.
        """

        llm_block = self.config["llm"]
        provider_key = os.getenv("LLM_PROVIDER" , "groq")

        if provider_key not in llm_block:
            log.error("LLM Provider not configured" , provider = provider_key)
            raise ValueError(f"LLM Provider {provider_key} not configured in TAML config")
        
        llm_config = llm_block[provider_key]
        provider = llm_config.get("provider")
        model_name  = llm_config.get("model_name")
        temperature = llm_config.get("temperature" , 0.2)
        max_tokens = llm_config.get("max_output_tokens" , 2048)

        log.info("Loading  LLM" , model= model_name , provider = provider)

        if provider == "google":
            return ChatGoogleGenerativeAI(
                model = model_name,
                google_api_key = self.api_key_mgr.get("GOOGLE_API_KEY"),
                temperature  =temperature , 
                max_output_tokens = max_tokens
            )

        elif provider == "groq":
            return ChatGroq(
                model=model_name,
                api_key=self.api_key_mgr.get("GROQ_API_KEY"), #type: ignore
                temperature=temperature,
            )

            
        else:
            log.error("Unsupprted LLM Provider", provider = provider)
            raise ValueError(f"Unsupported LLM Provider: {provider}")
        
if __name__ == "__main__":
    loader = ModelLoader()
    embeddings = loader.load_embedding()
    print(f"Embedding Model Loaded :{embeddings}")
    result = embeddings.embed_query("Hellow How are You ?")
    print(f"Embeddding Result : {result}")

    llm = loader.load_llm()
    print
    (f"LLM Loaded : {llm}")
    result = llm.invoke("Hello How are you ?")
    print(f"LLM Result : {result.content}")

        
        

