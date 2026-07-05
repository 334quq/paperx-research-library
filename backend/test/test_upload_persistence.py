def test_docx_upload_is_rejected(client) -> None:
    response = client.post(
        "/papers/upload",
        files={
            "file": (
                "draft-notes.docx",
                b"fake-docx-content",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )

    assert response.status_code == 415
