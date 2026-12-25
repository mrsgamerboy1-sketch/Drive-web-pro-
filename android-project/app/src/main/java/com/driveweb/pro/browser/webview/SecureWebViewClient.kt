package com.driveweb.pro.browser.webview

import android.net.http.SslError
import android.webkit.SslErrorHandler
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import com.driveweb.pro.browser.security.UrlDecision
import com.driveweb.pro.browser.security.UrlSecurityValidator
import java.io.ByteArrayInputStream

class SecureWebViewClient(
    private val trackerBlockingEnabled: () -> Boolean,
    private val onPageStartedCallback: (String) -> Unit,
    private val onPageFinishedCallback: (String, String?) -> Unit,
    private val onSslErrorRefused: (String, Int) -> Unit,
    private val onTrackerBlocked: (String) -> Unit,
    private val onExternalIntentRequested: (String) -> Unit
) : WebViewClient() {

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url.toString()
        return when (val decision = UrlSecurityValidator.evaluate(url)) {
            UrlDecision.AllowInWebView -> false
            is UrlDecision.OpenExternalIntent -> {
                onExternalIntentRequested(decision.uri.toString())
                true
            }
            is UrlDecision.Block -> true
        }
    }

    override fun shouldInterceptRequest(
        view: WebView,
        request: WebResourceRequest
    ): WebResourceResponse? {
        if (trackerBlockingEnabled() && UrlSecurityValidator.isKnownTrackerHost(request.url.host)) {
            onTrackerBlocked(request.url.host ?: "tracker")
            return WebResourceResponse(
                "text/plain",
                "UTF-8",
                204,
                "Blocked",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0))
            )
        }
        return super.shouldInterceptRequest(view, request)
    }

    override fun onReceivedSslError(
        view: WebView,
        handler: SslErrorHandler,
        error: SslError
    ) {
        // Security requirement: NEVER call handler.proceed()
        handler.cancel()
        onSslErrorRefused(error.url ?: "", error.primaryError)
    }

    override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
        super.onPageStarted(view, url, favicon)
        onPageStartedCallback(url)
    }

    override fun onPageFinished(view: WebView, url: String) {
        super.onPageFinished(view, url)
        onPageFinishedCallback(url, view.title)
    }
}
