package com.ahmed.muallaqat;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * أطلال — lean native shell (renamed from المعلّقات in v2.0; same package
 * and signing key, so it installs over v1 and keeps localStorage progress).
 *
 * The whole app (library / poet / reader / map / prosody / search)
 * lives in assets/index.html and is fully offline: no INTERNET permission,
 * no permissions at all. DOM storage is enabled so memorization progress
 * and settings in localStorage persist across restarts.
 *
 * Back button: the web app pushes a history entry per in-app screen, so
 * WebView.canGoBack() walks reader -> poet -> library; at the library
 * root there is nothing to go back to and the activity finishes.
 */
public class MainActivity extends Activity {

    private static final int PARCHMENT = 0xFFEBE0C6;
    private static final int NIGHT = 0xFF0A0E1C;
    private WebView webView;

    /**
     * Small bridge used by the web UI: plain-text share, verse-card PNG
     * share/save (v3.1), and chrome colors. Still zero permissions:
     * sharing goes through CardFileProvider over the cache dir, saving
     * through MediaStore (no permission needed on Android 10+).
     */
    public class Bridge {
        @JavascriptInterface
        public void shareText(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(send, "مشاركة البيت"));
                }
            });
        }

        /** Share the generated verse card PNG (base64 from canvas). */
        @JavascriptInterface
        public void shareImage(final String base64, final String fileName) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        String name = safeName(fileName);
                        File f = new File(CardFileProvider.cardsDir(MainActivity.this), name);
                        FileOutputStream out = new FileOutputStream(f);
                        out.write(Base64.decode(base64, Base64.DEFAULT));
                        out.close();
                        Uri uri = Uri.parse("content://com.ahmed.muallaqat.files/" + name);
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("image/png");
                        send.putExtra(Intent.EXTRA_STREAM, uri);
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send, "مشاركة البطاقة"));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this,
                                "تعذّرت مشاركة البطاقة", Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }

        /**
         * Save the card into Pictures/أطلال via MediaStore.
         * Returns "ok", "unsupported" (below Android 10, where saving
         * would need a storage permission this app refuses to ask for),
         * or "error".
         */
        @JavascriptInterface
        public String saveImage(String base64, String fileName) {
            if (Build.VERSION.SDK_INT < 29) return "unsupported";
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName(fileName));
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/أطلال");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
                Uri uri = getContentResolver().insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return "error";
                OutputStream out = getContentResolver().openOutputStream(uri);
                if (out == null) return "error";
                out.write(Base64.decode(base64, Base64.DEFAULT));
                out.close();
                values.clear();
                values.put(MediaStore.Images.Media.IS_PENDING, 0);
                getContentResolver().update(uri, values, null, null);
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        private String safeName(String fileName) {
            String name = fileName == null ? "atlal-card.png" : fileName;
            name = name.replaceAll("[^A-Za-z0-9._-]", "-");
            return name.endsWith(".png") ? name : name + ".png";
        }

        @JavascriptInterface
        public void setChrome(final boolean night) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int bg = night ? NIGHT : PARCHMENT;
                    if (webView != null) webView.setBackgroundColor(bg);
                    getWindow().setStatusBarColor(bg);
                    getWindow().setNavigationBarColor(bg);
                    int flags = getWindow().getDecorView().getSystemUiVisibility();
                    if (night) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    } else {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                    getWindow().getDecorView().setSystemUiVisibility(flags);
                }
            });
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(PARCHMENT);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);   // localStorage progress/settings
        settings.setAllowFileAccess(true);     // file:///android_asset/
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(false);
        settings.setUseWideViewPort(false);
        settings.setTextZoom(100);

        webView.addJavascriptInterface(new Bridge(), "Android");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view, WebResourceRequest request) {
                // Only bundled assets may load. There are no external
                // links in the app; block anything else rather than
                // opening a browser (and there is no INTERNET anyway).
                String url = request.getUrl() == null
                        ? "" : request.getUrl().toString();
                return !url.startsWith("file:///android_asset/");
            }
        });

        setContentView(webView);
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/index.html");
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
