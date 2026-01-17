import pathlib 
import pytest

from multi_doc_chat.src.document_chat.retrieval import CoversationalRAG
from multi_doc_chat.exception.custom_exception import DocumentPortalException

def test_coversationalrag_error_handling(tmp_dirs , stub_model_loader):
    rag  = CoversationalRAG(session_id="s1")
    with pytest.raises(DocumentPortalException):
        rag.invoke("hello")

    with pytest.raises(DocumentPortalException):
        rag.load_retriever_From_faiss(index_path= "faiss_index/does_not_exist")