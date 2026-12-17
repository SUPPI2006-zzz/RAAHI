"""Supabase PostgREST client that forwards user JWTs so RLS remains active."""

from __future__ import annotations

from typing import Any

import httpx


class SupabaseServiceError(Exception):
    """Raised when a Supabase REST operation fails."""

    def __init__(self, code: str, message: str, status_code: int = 503) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class SupabaseService:
    """Lightweight PostgREST wrapper enforcing user-scoped RLS via Bearer JWT."""

    def __init__(
        self,
        supabase_url: str,
        publishable_key: str,
        *,
        transport: httpx.BaseTransport | None = None,
        timeout: float = 8.0,
    ) -> None:
        self.supabase_url = supabase_url.rstrip("/")
        self.publishable_key = publishable_key
        self._transport = transport
        self._timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.supabase_url and self.publishable_key)

    def _headers(self, access_token: str, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.publishable_key,
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    def _request(
        self,
        method: str,
        table: str,
        *,
        access_token: str,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        prefer: str | None = None,
    ) -> Any:
        if not self.is_configured:
            raise SupabaseServiceError(
                "DATABASE_NOT_CONFIGURED",
                "Supabase connection is not configured.",
                status_code=503,
            )

        url = f"{self.supabase_url}/rest/v1/{table}"
        try:
            with httpx.Client(
                transport=self._transport, timeout=self._timeout
            ) as client:
                response = client.request(
                    method,
                    url,
                    headers=self._headers(access_token, prefer=prefer),
                    params=params,
                    json=json_body,
                )
        except httpx.RequestError as exc:
            raise SupabaseServiceError(
                "DATABASE_UNAVAILABLE",
                "Unable to reach database service.",
                status_code=503,
            ) from exc

        if response.status_code == 409:
            raise SupabaseServiceError(
                "DUPLICATE_RECORD",
                "A matching record already exists.",
                status_code=409,
            )
        if response.status_code in (401, 403):
            raise SupabaseServiceError(
                "FORBIDDEN",
                "You do not have permission to access this record.",
                status_code=403,
            )
        if response.status_code == 404:
            raise SupabaseServiceError(
                "RECORD_NOT_FOUND",
                "The requested record was not found.",
                status_code=404,
            )
        if response.status_code >= 400:
            raise SupabaseServiceError(
                "DATABASE_ERROR",
                "Database request failed.",
                status_code=502 if response.status_code >= 500 else 422,
            )

        if not response.text:
            return None
        return response.json()

    def select(
        self,
        table: str,
        *,
        access_token: str,
        filters: dict[str, str] | None = None,
        order: str | None = None,
        limit: int | None = None,
        offset: int | None = None,
    ) -> list[dict[str, Any]]:
        params: dict[str, Any] = {"select": "*"}
        if filters:
            params.update(filters)
        if order:
            params["order"] = order
        if limit is not None:
            params["limit"] = str(limit)
        if offset is not None:
            params["offset"] = str(offset)
        result = self._request("GET", table, access_token=access_token, params=params)
        return result if isinstance(result, list) else []

    def insert(
        self,
        table: str,
        *,
        access_token: str,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        result = self._request(
            "POST",
            table,
            access_token=access_token,
            json_body=payload,
            prefer="return=representation",
        )
        if isinstance(result, list) and result:
            return result[0]
        return result or {}

    def update(
        self,
        table: str,
        *,
        access_token: str,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        result = self._request(
            "PATCH",
            table,
            access_token=access_token,
            params=filters,
            json_body=payload,
            prefer="return=representation",
        )
        return result if isinstance(result, list) else []

    def upsert(
        self,
        table: str,
        *,
        access_token: str,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        result = self._request(
            "POST",
            table,
            access_token=access_token,
            json_body=payload,
            prefer="resolution=merge-duplicates,return=representation",
        )
        if isinstance(result, list) and result:
            return result[0]
        return result or {}

    def delete(
        self,
        table: str,
        *,
        access_token: str,
        filters: dict[str, str],
    ) -> list[dict[str, Any]]:
        result = self._request(
            "DELETE",
            table,
            access_token=access_token,
            params=filters,
            prefer="return=representation",
        )
        return result if isinstance(result, list) else []
