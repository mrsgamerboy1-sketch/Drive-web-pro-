package com.driveweb.pro

import android.content.Intent
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.driveweb.pro.automotive.RearStereoActivity
import com.driveweb.pro.browser.webview.SecureWebViewClient
import com.driveweb.pro.browser.webview.WebViewConfigurator
import dagger.hilt.android.AndroidEntryPoint
import java.net.URLEncoder

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val startUrl = intent?.dataString
            ?.takeIf { it.startsWith("https://") || it.startsWith("http://") }
            ?: "https://www.google.com"

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    DriveWebPhoneBrowser(
                        initialUrl = startUrl,
                        onOpenRearStereo = {
                            startActivity(Intent(this, RearStereoActivity::class.java))
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun DriveWebPhoneBrowser(
    initialUrl: String,
    onOpenRearStereo: () -> Unit
) {
    var address by remember { mutableStateOf(initialUrl) }
    var targetUrl by remember { mutableStateOf(initialUrl) }
    var lastLoadedUrl by remember { mutableStateOf("") }
    var sslWarning by remember { mutableStateOf<String?>(null) }

    fun navigate(raw: String) {
        val trimmed = raw.trim()
        if (trimmed.isBlank()) return
        sslWarning = null
        targetUrl = when {
            trimmed.startsWith("https://") || trimmed.startsWith("http://") -> trimmed
            !trimmed.contains(" ") && trimmed.contains(".") -> "https://$trimmed"
            else -> "https://www.google.com/search?q=" + URLEncoder.encode(trimmed, "UTF-8")
        }
        address = targetUrl
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = address,
                onValueChange = { address = it },
                singleLine = true,
                placeholder = { Text("Search or URL") },
                modifier = Modifier.weight(1f)
            )
            Button(onClick = { navigate(address) }) {
                Text("Go")
            }
            Button(onClick = onOpenRearStereo) {
                Text("Rear Stereo")
            }
        }

        sslWarning?.let { warning ->
            Text(
                text = warning,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
            )
        }

        AndroidView(
            modifier = Modifier.weight(1f).fillMaxWidth(),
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
                    webChromeClient = WebChromeClient()
                    webViewClient = SecureWebViewClient(
                        trackerBlockingEnabled = { true },
                        onPageStartedCallback = { url -> address = url },
                        onPageFinishedCallback = { url, _ -> address = url },
                        onSslErrorRefused = { url, _ ->
                            sslWarning = "Blocked untrusted SSL certificate for $url"
                        },
                        onTrackerBlocked = {},
                        onExternalIntentRequested = {}
                    )
                    lastLoadedUrl = targetUrl
                    loadUrl(targetUrl)
                }
            },
            update = { webView ->
                if (lastLoadedUrl != targetUrl) {
                    lastLoadedUrl = targetUrl
                    webView.loadUrl(targetUrl)
                }
            }
        )
    }
}
