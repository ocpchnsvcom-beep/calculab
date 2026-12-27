package com.apkforge.khoanhkhac;

import android.Manifest;
import android.app.Activity;
import android.app.RecoverableSecurityException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.IntentSender;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation;
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenter;
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class MainActivity extends Activity {
    private static final String HOST = "app.local";
    private static final int REQ_READ = 1;
    private static final int REQ_DELETE = 2;
    private WebView web;
    private final Map<Long, Boolean> isVideo = new ConcurrentHashMap<>();
    private List<Long> deleting = new ArrayList<>();
    private boolean retryDelete;
    private boolean loaded;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF120F17);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serve(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                loaded = true;
                refresh();
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");

        String[] permissions = Build.VERSION.SDK_INT >= 33
                ? new String[]{Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO}
                : new String[]{Manifest.permission.READ_EXTERNAL_STORAGE};
        requestPermissions(permissions, REQ_READ);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        refresh();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refresh();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.back ? window.back() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    private void refresh() {
        if (loaded) js("window.reload && window.reload()");
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    private Uri uriOf(long id) {
        Uri base = Boolean.TRUE.equals(isVideo.get(id))
                ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        return ContentUris.withAppendedId(base, id);
    }

    private WebResourceResponse serve(Uri url) {
        if (!HOST.equals(url.getHost())) return null;
        try {
            List<String> parts = url.getPathSegments();
            if (parts.size() == 1 && "index.html".equals(parts.get(0))) {
                return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
            }
            if (parts.size() == 2) {
                long id = Long.parseLong(parts.get(1));
                Bitmap bitmap;
                if ("thumb".equals(parts.get(0))) {
                    bitmap = getContentResolver().loadThumbnail(uriOf(id), new Size(360, 360), null);
                } else {
                    ImageDecoder.Source source = ImageDecoder.createSource(getContentResolver(), uriOf(id));
                    bitmap = ImageDecoder.decodeBitmap(source, (decoder, info, src) -> {
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int w = info.getSize().getWidth();
                        int h = info.getSize().getHeight();
                        float k = Math.min(1f, 2048f / Math.max(w, h));
                        decoder.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
                    });
                }
                boolean alpha = bitmap.hasAlpha();
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                bitmap.compress(alpha ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, 90, out);
                return new WebResourceResponse(alpha ? "image/png" : "image/jpeg", null,
                        new ByteArrayInputStream(out.toByteArray()));
            }
        } catch (Exception | OutOfMemoryError ignored) {
            // Trả về 404 bên dưới.
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null,
                new ByteArrayInputStream(new byte[0]));
    }

    private static byte[] decodeDataUrl(String url) {
        return Base64.decode(url.substring(url.indexOf(',') + 1), Base64.DEFAULT);
    }

    private void deleteMedia(List<Long> ids) {
        deleting = ids;
        retryDelete = false;
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                List<Uri> uris = new ArrayList<>();
                for (long id : ids) uris.add(uriOf(id));
                IntentSender sender = MediaStore.createDeleteRequest(getContentResolver(), uris).getIntentSender();
                startIntentSenderForResult(sender, REQ_DELETE, null, 0, 0, 0);
                return;
            }
            // Android 10: xoá từng ảnh, hệ thống có thể hỏi quyền cho từng ảnh.
            List<Long> done = new ArrayList<>();
            for (long id : ids) {
                try {
                    getContentResolver().delete(uriOf(id), null, null);
                    done.add(id);
                } catch (RecoverableSecurityException e) {
                    retryDelete = true;
                    startIntentSenderForResult(e.getUserAction().getActionIntent().getIntentSender(),
                            REQ_DELETE, null, 0, 0, 0);
                    break;
                }
            }
            if (!done.isEmpty()) js("window.onDeleted(" + new JSONArray(done) + ")");
        } catch (Exception e) {
            js("toast('Không xoá được ảnh')");
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != REQ_DELETE || result != RESULT_OK) return;
        if (retryDelete) {
            deleteMedia(deleting);
        } else {
            js("window.onDeleted(" + new JSONArray(deleting) + ")");
        }
    }

    private class Bridge {
        @JavascriptInterface
        public String list() {
            JSONArray items = new JSONArray();
            String[] columns = {"_id", "_display_name", "datetaken", "date_modified", "_size",
                    "bucket_display_name", "media_type"};
            try (Cursor c = getContentResolver().query(MediaStore.Files.getContentUri("external"), columns,
                    "media_type IN (1,3)", null, "date_modified DESC")) {
                while (c != null && c.moveToNext()) {
                    long id = c.getLong(0);
                    boolean video = c.getInt(6) == 3;
                    isVideo.put(id, video);
                    long date = c.getLong(2);
                    if (date <= 0) date = c.getLong(3) * 1000;
                    String album = c.getString(5);
                    if (album == null) album = "Khác";
                    if (album.equalsIgnoreCase("Screenshots")) album = "Ảnh chụp màn hình";
                    if (album.equals("Camera")) album = "Máy ảnh";
                    JSONObject item = new JSONObject();
                    item.put("id", id);
                    item.put("name", c.getString(1) == null ? "Ảnh" : c.getString(1));
                    item.put("date", date);
                    item.put("size", c.getLong(4));
                    item.put("album", album);
                    item.put("video", video);
                    items.put(item);
                }
            } catch (Exception ignored) {
                // Chưa được cấp quyền: trả về danh sách rỗng.
            }
            return items.toString();
        }

        @JavascriptInterface
        public boolean save(String dataUrl, String name) {
            boolean png = dataUrl.startsWith("data:image/png");
            ContentResolver resolver = getContentResolver();
            ContentValues values = new ContentValues();
            String clean = name.replaceAll("\\.[A-Za-z0-9]{2,4}(?= |$)", "").replaceAll("[\\\\/:*?\"<>|]", " ");
            values.put("_display_name", clean + " " + System.currentTimeMillis() + (png ? ".png" : ".jpg"));
            values.put("mime_type", png ? "image/png" : "image/jpeg");
            values.put("relative_path", "Pictures/KhoanhKhac");
            values.put("datetaken", System.currentTimeMillis());
            Uri uri = null;
            try {
                uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    out.write(decodeDataUrl(dataUrl));
                }
                return true;
            } catch (Exception e) {
                if (uri != null) resolver.delete(uri, null, null);
                return false;
            }
        }

        @JavascriptInterface
        public void share(String ids) {
            String[] parts = ids.split(",");
            if (parts.length == 1) {
                open(Long.parseLong(parts[0]), true);
                return;
            }
            ArrayList<Uri> uris = new ArrayList<>();
            boolean images = false;
            boolean videos = false;
            for (String part : parts) {
                long id = Long.parseLong(part);
                uris.add(uriOf(id));
                if (Boolean.TRUE.equals(isVideo.get(id))) videos = true;
                else images = true;
            }
            String type = images && videos ? "*/*" : videos ? "video/*" : "image/*";
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_SEND_MULTIPLE);
                    intent.setType(type);
                    intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                    ClipData clip = ClipData.newUri(getContentResolver(), "media", uris.get(0));
                    for (int i = 1; i < uris.size(); i++) clip.addItem(new ClipData.Item(uris.get(i)));
                    intent.setClipData(clip);
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(intent, "Chia sẻ " + uris.size() + " mục"));
                } catch (Exception e) {
                    js("toast('Không chia sẻ được')");
                }
            });
        }

        @JavascriptInterface
        public void play(String id) {
            open(Long.parseLong(id), false);
        }

        private void open(long id, boolean share) {
            runOnUiThread(() -> {
                try {
                    String type = Boolean.TRUE.equals(isVideo.get(id)) ? "video/*" : "image/*";
                    Intent intent = new Intent(share ? Intent.ACTION_SEND : Intent.ACTION_VIEW);
                    if (share) {
                        intent.setType(type);
                        intent.putExtra(Intent.EXTRA_STREAM, uriOf(id));
                    } else {
                        intent.setDataAndType(uriOf(id), type);
                    }
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(share ? Intent.createChooser(intent, "Chia sẻ") : intent);
                } catch (Exception e) {
                    js("toast('Không mở được')");
                }
            });
        }

        @JavascriptInterface
        public void delete(String ids) {
            List<Long> list = new ArrayList<>();
            for (String id : ids.split(",")) list.add(Long.parseLong(id));
            runOnUiThread(() -> deleteMedia(list));
        }

        @JavascriptInterface
        public void segment(String dataUrl) {
            try {
                byte[] bytes = decodeDataUrl(dataUrl);
                Bitmap input = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                SubjectSegmenter segmenter = SubjectSegmentation.getClient(
                        new SubjectSegmenterOptions.Builder().enableForegroundBitmap().build());
                segmenter.process(InputImage.fromBitmap(input, 0))
                        .addOnSuccessListener(result -> {
                            Bitmap front = result.getForegroundBitmap();
                            if (front == null) {
                                js("window.aiDone(null,'AI không tìm thấy chủ thể')");
                                return;
                            }
                            ByteArrayOutputStream out = new ByteArrayOutputStream();
                            front.compress(Bitmap.CompressFormat.PNG, 100, out);
                            js("window.aiDone('data:image/png;base64,"
                                    + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP) + "')");
                            segmenter.close();
                        })
                        .addOnFailureListener(e -> js(
                                "window.aiDone(null,'Máy đang tải mô hình AI, hãy bật mạng và thử lại')"));
            } catch (Exception e) {
                js("window.aiDone(null,'Không chạy được AI trên máy này')");
            }
        }
    }
}
