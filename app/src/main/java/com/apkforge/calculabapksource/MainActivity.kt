package com.apkforge.calculabapksource

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.util.Base64
import android.webkit.JavascriptInterface
import android.widget.Toast
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.launch
import org.json.JSONObject
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private companion object {
        const val DOWNLOAD_HOOK = """
(function () {
  if (window.__saverHooked) return;
  window.__saverHooked = true;
  var proto = HTMLAnchorElement.prototype;
  function take(a) {
    if (!a.hasAttribute('download') || !/^(blob|data):/.test(a.href)) return false;
    var name = a.getAttribute('download') || 'download';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
      var fr = new FileReader();
      fr.onload = function () {
        AndroidSaver.save(String(fr.result).split(',').pop(), b.type, name);
      };
      fr.readAsDataURL(b);
    });
    return true;
  }
  var click = proto.click;
  proto.click = function () { if (!take(this)) click.call(this); };
  var dispatch = proto.dispatchEvent;
  proto.dispatchEvent = function (e) {
    if (e.type === 'click' && take(this)) return true;
    return dispatch.call(this, e);
  };
})();
"""
    }

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback.onReceiveValue(uris)
        filePathCallback = null
    }

    // Lưu file (PDF, ảnh đồ thị): WebView không tự tải được blob:/data:
    private var pendingFile: ByteArray? = null

    private val saveFileLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val bytes = pendingFile
        pendingFile = null
        val uri = result.data?.data
        if (result.resultCode == RESULT_OK && uri != null && bytes != null) {
            val ok = runCatching {
                contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
            }.isSuccess
            Toast.makeText(this, if (ok) "Đã lưu file" else "Lưu file thất bại", Toast.LENGTH_SHORT).show()
        }
    }

    inner class FileSaver {
        @JavascriptInterface
        fun save(base64: String, mime: String, name: String) {
            runOnUiThread {
                pendingFile = Base64.decode(base64, Base64.DEFAULT)
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = mime.ifBlank { "application/octet-stream" }
                    putExtra(Intent.EXTRA_TITLE, name)
                }
                runCatching { saveFileLauncher.launch(intent) }
            }
        }
    }

    inner class GoogleAuthBridge {
        @JavascriptInterface
        fun signIn(webClientId: String) {
            runOnUiThread {
                lifecycleScope.launch {
                    try {
                        val request = GetCredentialRequest.Builder()
                            .addCredentialOption(GetSignInWithGoogleOption.Builder(webClientId).build())
                            .build()
                        val credential = CredentialManager.create(this@MainActivity)
                            .getCredential(this@MainActivity, request).credential
                        sendGoogleToken(GoogleIdTokenCredential.createFrom(credential.data).idToken, "")
                    } catch (_: GetCredentialCancellationException) {
                        sendGoogleToken("", "Đăng nhập bị hủy, hoặc ứng dụng chưa được đăng ký với Google.")
                    } catch (e: Exception) {
                        sendGoogleToken("", "Không đăng nhập được: ${e.message}")
                    }
                }
            }
        }
    }

    private fun sendGoogleToken(token: String, error: String) {
        webView.evaluateJavascript(
            "window.__onGoogleToken && window.__onGoogleToken(${JSONObject.quote(token)}, ${JSONObject.quote(error)})",
            null
        )
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.parseColor("#0F172A")
        window.navigationBarColor = Color.parseColor("#0F172A")
        

        swipeRefresh = SwipeRefreshLayout(this).apply {
            isEnabled = true
            setColorSchemeColors(Color.parseColor("#10B981"))
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0F172A"))
            settings.apply {
                javaScriptEnabled = true
                textZoom = 118 // chữ to hơn
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                allowContentAccess = true
                useWideViewPort = true
                loadWithOverviewMode = true
                builtInZoomControls = false
                displayZoomControls = false
                setSupportZoom(false)
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            }
        }

        webView.addJavascriptInterface(FileSaver(), "AndroidSaver")
        webView.addJavascriptInterface(GoogleAuthBridge(), "AndroidAuth")

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url.toString()
                if (url.startsWith("https://appassets.androidplatform.net/") ||
                    url.startsWith("https://appassets.androidplatform.net/")
                ) {
                    return false
                }
                if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("intent:")) {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                if (url.startsWith("https://appassets.androidplatform.net/")) {
                    view.evaluateJavascript(DOWNLOAD_HOOK, null)
                }
                swipeRefresh.isRefreshing = false
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                super.onReceivedError(view, request, error)
                if (request.isForMainFrame) {
                    swipeRefresh.isRefreshing = false
                    view.loadUrl("https://appassets.androidplatform.net/assets/www/_apkforge_offline.html")
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread { request.grant(request.resources) }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String,
                callback: GeolocationPermissions.Callback
            ) {
                callback.invoke(origin, true, false)
            }

            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    fileChooserLauncher.launch(fileChooserParams.createIntent())
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }

            override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                return super.onConsoleMessage(consoleMessage)
            }
        }

        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }
        swipeRefresh.addView(webView)
        setContentView(swipeRefresh)

        // Android 15 vẽ tràn viền: chừa chỗ cho thanh trạng thái và thanh điều hướng
        ViewCompat.setOnApplyWindowInsetsListener(swipeRefresh) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        swipeRefresh.setBackgroundColor(Color.parseColor("#0F172A"))
        WindowCompat.getInsetsController(window, swipeRefresh).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        if (savedInstanceState == null) {
            webView.loadUrl("https://appassets.androidplatform.net/assets/www/app.html")
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    
}
