from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_returns_friendly_status() -> None:
    json_resp = client.get("/")
    assert json_resp.status_code == 200
    body = json_resp.json()
    assert body["status"] == "ok"
    assert body["health"] == "/api/v1/health"
    assert body["docs"] == "/docs"

    html_resp = client.get("/", headers={"Accept": "text/html"})
    assert html_resp.status_code == 200
    assert "API Connected" in html_resp.text


def test_health_check_returns_ok() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert "X-Request-ID" in response.headers


def test_not_found_returns_standard_error_envelope() -> None:
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    body = response.json()
    assert "error" in body
    assert body["error"]["code"] == "HTTP_404"
