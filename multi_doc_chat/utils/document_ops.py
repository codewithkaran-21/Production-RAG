from __future__ import annotations
from pathlib import Path
from typing import Iterable , List
from langchain_classic.schema import Document
from langchain_community.document_loaders import PyPDFLoader , Docx2txtLoader  ,TextLoader
from multi_doc_chat.logger import GLOBAL_LOGGER as log 
from multi_doc_chat.exception.custom_exception import DocumentPortalException
from fastapi import UploadFile

SUPPORTED_EXTENSIONS = {".pdf" , ".docx" , ".txt"}

def load_documents(paths: Iterable[Path]) -> List[Document]:
    docs: List[Document] = []

    try:
        for p in paths:
            p = Path(p)

            if not p.exists():
                log.error("File does not exist", filename=str(p))
                continue

            ext = p.suffix.lower()
            log.info("Loading file", filename=str(p), extension=ext)

            if ext == ".pdf":
                loader = PyPDFLoader(str(p))
            elif ext == ".docx":
                loader = Docx2txtLoader(str(p))
            elif ext == ".txt":
                loader = TextLoader(str(p))
            else:
                log.warning("Unsupported file type", filename=str(p))
                continue

            loaded_docs = loader.load()

            log.info(
                "Loader result",
                filename=str(p),
                pages=len(loaded_docs)
            )

            docs.extend(loaded_docs)

        return docs

    except Exception as e:
        log.error("Failed loading documents", error=str(e))
        raise DocumentPortalException(f"Error loading documents: {e}")

    
class FastAPIFileAdapter:
    """Adapt FastAPI UploadFile to a simple object with .name and .getbuffer()."""
    def __init__(self , uf : UploadFile):
        self._uf = uf 
        self.name = uf.filename or "file"

    def getbuffer(self) -> bytes:
        self._uf.file.seek(0)
        return self._uf.file.read()
    