package com.driveweb.pro.browser.security

import android.net.Uri

sealed interface UrlDecision {
    data object AllowInWebView : UrlDecision
    data class OpenExternalIntent(val uri: Uri) : UrlDecision
    data class Block(val reason: String) : UrlDecision
}

object UrlSecurityValidator {
    private val blockedSchemes = setOf("javascript", "vbscript", "file", "content", "data")
    private val externalSchemes = setOf("mailto", "tel", "geo", "sms", "market")
    private val trackerSuffixes = listOf(
        "doubleclick.net",
        "googlesyndication.com",
        "google-analytics.com",
        "scorecardresearch.com",
        "taboola.com",
        "outbrain.com"
    )

    fun evaluate(rawUrl: String): UrlDecision {
        val uri = runCatching { Uri.parse(rawUrl.trim()) }.getOrNull()
            ?: return UrlDecision.Block("Malformed URI")
        val scheme = uri.scheme?.lowercase()
            ?: return UrlDecision.Block("Missing scheme")

        return when {
            scheme in blockedSchemes -> UrlDecision.Block("Disallowed scheme: $scheme")
            scheme == "https" -> UrlDecision.AllowInWebView
            scheme == "http" -> UrlDecision.AllowInWebView
            scheme in externalSchemes -> UrlDecision.OpenExternalIntent(uri)
            else -> UrlDecision.Block("Unsupported external scheme: $scheme")
        }
    }

    fun isKnownTrackerHost(host: String?): Boolean {
        if (host.isNullOrBlank()) return false
        val normalized = host.lowercase().removePrefix("www.")
        return trackerSuffixes.any { normalized == it || normalized.endsWith(".$it") }
    }
}
