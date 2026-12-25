package com.driveweb.pro.automotive

import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.driveweb.pro.browser.webview.SecureWebViewClient
import com.driveweb.pro.browser.webview.WebViewConfigurator

/**
 * Rear-seat passenger entertainment activity for Android rear stereos / headrest displays.
 * Keep this activity strictly on passenger displays or parked vehicles — never for the driver while moving.
 */
class RearStereoActivity : ComponentActivity() {
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private lateinit var fullscreenContainer: FrameLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        fullscreenContainer = FrameLayout(this).apply {
            visibility = View.GONE
            setBackgroundColor(android.graphics.Color.BLACK)
        }

        setContent {
            MaterialTheme {
                RearStereoScreenContent(
                    onEnterFullscreen = { view, callback ->
                        customView = view
                        customViewCallback = callback
                        fullscreenContainer.addView(
                            view,
                            ViewGroup.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT,
                                ViewGroup.LayoutParams.MATCH_PARENT
                            )
                        )
                        fullscreenContainer.visibility = View.VISIBLE
                    },
                    onExitFullscreen = {
                        customView?.let { fullscreenContainer.removeView(it) }
                        customView = null
                        customViewCallback?.onCustomViewHidden()
                        customViewCallback = null
                        fullscreenContainer.visibility = View.GONE
                    },
                    onExit = { finish() }
                )
            }
        }

        addContentView(
            fullscreenContainer,
            ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
    }
}

@Composable
private fun RearStereoScreenContent(
    onEnterFullscreen: (View, WebChromeClient.CustomViewCallback) -> Unit,
    onExitFullscreen: () -> Unit,
    onExit: () -> Unit
) {
    var mode by remember { mutableStateOf("youtube") }
    var lastLoadedMode by remember { mutableStateOf("youtube") }
    val activeUrl = if (mode == "youtube") "https://m.youtube.com" else "https://en.wikipedia.org"

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF020617))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A))
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Button(onClick = onExit) { Text("Back") }
            Text(
                text = "Rear Stereo — Passenger Display",
                color = Color.White,
                modifier = Modifier.weight(1f)
            )
            Button(onClick = { mode = "youtube" }) { Text("YouTube") }
            Button(onClick = { mode = "browser" }) { Text("Browser") }
        }

        Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        WebViewConfigurator.apply(
                            webView = this,
                            javaScriptEnabled = true,
                            desktopMode = false,
                            textZoomPercent = 100,
                            blockThirdPartyCookies = true,
                            isPrivate = false
                        )
                        webViewClient = SecureWebViewClient(
                            trackerBlockingEnabled = { true },
                            onPageStartedCallback = {},
                            onPageFinishedCallback = { _, _ -> },
                            onSslErrorRefused = { _, _ -> },
                            onTrackerBlocked = {},
                            onExternalIntentRequested = {}
                        )
                        webChromeClient = object : WebChromeClient() {
                            override fun onShowCustomView(
                                view: View,
                                callback: CustomViewCallback
                            ) = onEnterFullscreen(view, callback)

                            override fun onHideCustomView() = onExitFullscreen()
                        }
                        loadUrl(activeUrl)
                    }
                },
                update = { webView ->
                    if (lastLoadedMode != mode) {
                        lastLoadedMode = mode
                        webView.loadUrl(activeUrl)
                    }
                }
            )
        }
    }
}
