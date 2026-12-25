package com.driveweb.pro.browser.webview

import android.annotation.SuppressLint
import android.webkit.CookieManager
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature

object WebViewConfigurator {
    @SuppressLint("SetJavaScriptEnabled")
    fun apply(
        webView: WebView,
        javaScriptEnabled: Boolean,
        desktopMode: Boolean,
        textZoomPercent: Int,
        blockThirdPartyCookies: Boolean,
        isPrivate: Boolean
    ) {
        with(webView.settings) {
            this.javaScriptEnabled = javaScriptEnabled
            domStorageEnabled = !isPrivate
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            builtInZoomControls = true
            displayZoomControls = false
            textZoom = textZoomPercent.coerceIn(75, 150)
            useWideViewPort = desktopMode
            loadWithOverviewMode = desktopMode
            cacheMode = if (isPrivate) WebSettings.LOAD_NO_CACHE else WebSettings.LOAD_DEFAULT
            userAgentString = if (desktopMode) {
                userAgentString.replace("Mobile", "").replace("Android", "X11; Linux x86_64")
            } else {
                WebSettings.getDefaultUserAgent(webView.context)
            }
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.SAFE_BROWSING_ENABLE)) {
            WebSettingsCompat.setSafeBrowsingEnabled(webView.settings, true)
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(!isPrivate)
            setAcceptThirdPartyCookies(webView, !blockThirdPartyCookies && !isPrivate)
        }
    }
}
