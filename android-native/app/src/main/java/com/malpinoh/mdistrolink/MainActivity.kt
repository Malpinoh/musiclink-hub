package com.malpinoh.mdistrolink

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import com.spotify.sdk.android.auth.AuthorizationClient
import com.spotify.sdk.android.auth.AuthorizationRequest
import com.spotify.sdk.android.auth.AuthorizationResponse
import com.spotify.sdk.android.auth.PKCEInformationFactory
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private var authInProgress = false
    private var pendingCodeVerifier: String? = null
    private var pendingOAuthState: String? = null

    companion object {
        private const val START_URL = "https://md.malpinohdistro.com.ng"
        private const val ALLOWED_HOST = "md.malpinohdistro.com.ng"
        private const val SPOTIFY_REDIRECT_URI = "mdistrolink://spotify-callback/spotify"
        private const val SPOTIFY_REQUEST_CODE = 7301
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.settings.setSupportMultipleWindows(false)
        webView.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.scheme == "https" && uri.host == ALLOWED_HOST) return false
                if (uri.scheme == "http" || uri.scheme == "https") {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    return true
                }
                return true
            }
        }
        webView.webChromeClient = WebChromeClient()
        webView.addJavascriptInterface(SpotifyBridge(), "MDistroNativeSpotify")

        val incoming = intent?.data
        val start = if (incoming?.scheme == "https" && incoming.host == ALLOWED_HOST) {
            incoming.toString()
        } else START_URL
        webView.loadUrl(start)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val incoming = intent.data
        if (incoming?.scheme == "https" && incoming.host == ALLOWED_HOST && ::webView.isInitialized) {
            webView.loadUrl(incoming.toString())
        }
    }

    private inner class SpotifyBridge {
        @JavascriptInterface
        fun authorizeSpotify(clientId: String, redirectUri: String, scopes: String, state: String) {
            runOnUiThread {
                if (authInProgress) return@runOnUiThread
                if (state.isNotBlank()) pendingOAuthState = state
                if (clientId.isBlank() || redirectUri != SPOTIFY_REDIRECT_URI ||
                    state.isBlank() || state.length > 4096 || scopes.isBlank()) {
                    deliverCallback(error = "invalid_request")
                    return@runOnUiThread
                }

                try {
                    val pkce = PKCEInformationFactory.create()
                    val request = AuthorizationRequest.Builder(
                        clientId,
                        AuthorizationResponse.Type.CODE,
                        SPOTIFY_REDIRECT_URI
                    )
                        .setScopes(scopes.split(" ").filter { it.isNotBlank() }.toTypedArray())
                        .setState(state)
                        .setPkceInformation(pkce)
                        .build()
                    pendingCodeVerifier = pkce.verifier

                    authInProgress = true
                    AuthorizationClient.openLoginActivity(this@MainActivity, SPOTIFY_REQUEST_CODE, request)
                } catch (_: Exception) {
                    authInProgress = false
                    deliverCallback(error = "native_authorization_unavailable")
                }
            }
        }
    }

    @Deprecated("Deprecated by Android, retained for Spotify auth-lib activity result compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != SPOTIFY_REQUEST_CODE) return

        authInProgress = false
        val response = AuthorizationClient.getResponse(resultCode, data)
        when (response.type) {
            AuthorizationResponse.Type.CODE -> deliverCallback(code = response.code, state = response.state, codeVerifier = pendingCodeVerifier)
            AuthorizationResponse.Type.ERROR -> deliverCallback(error = response.error ?: "authorization_failed", state = response.state, codeVerifier = pendingCodeVerifier)
            else -> deliverCallback(error = "authorization_cancelled", state = response.state)
        }
    }

    private fun deliverCallback(code: String? = null, state: String? = null, error: String? = null, codeVerifier: String? = null) {
        val callbackState = state ?: pendingOAuthState
        val callback = Uri.parse("$START_URL/callback/spotify").buildUpon().apply {
            if (!code.isNullOrBlank()) appendQueryParameter("code", code)
            if (!callbackState.isNullOrBlank()) appendQueryParameter("state", callbackState)
            if (!error.isNullOrBlank()) appendQueryParameter("error", error)

        }.build().toString()
        pendingCodeVerifier = null
        pendingOAuthState = null
        runOnUiThread {
            if (::webView.isInitialized) {
                val script = if (!codeVerifier.isNullOrBlank()) {
                    "sessionStorage.setItem(\"mdistro_spotify_pkce_verifier\", " + JSONObject.quote(codeVerifier) + ");" +
                        "window.location.assign(" + JSONObject.quote(callback) + ");"
                } else {
                    "window.location.assign(" + JSONObject.quote(callback) + ");"
                }
                webView.evaluateJavascript(script, null)
            }
        }
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }
}
