package com.nkbhd.sikakasa;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.ContentObserver;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.provider.Telephony;
import android.content.res.Configuration;
import android.os.Build;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private static final int REQUEST_CSV = 1;
    private static final int REQUEST_BACKUP = 2;
    private static final int REQUEST_AUTO = 3;
    private static final int REQUEST_OPEN = 4;
    private static final int REQUEST_SMS = 5;
    private static final int REQUEST_NOTIFY = 6;
    private static final int MAX_BACKUP_BYTES = 30 * 1024 * 1024;

    private WebView webView;
    private SharedPreferences prefs;
    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private ContentObserver smsObserver;
    private volatile String sharedText = "";
    private volatile String pickedText = "";
    private volatile boolean openAdd = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        prefs = getSharedPreferences("sika", MODE_PRIVATE);

        webView = new WebView(this);
        // The start-up animation is black. The page asks for its own colours when that ends.
        getWindow().setStatusBarColor(0xFF000000);
        webView.setBackgroundColor(0xFF000000);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // The page comes from the app's own assets, which load without file access. Nothing on the phone's storage can be read.
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setSaveFormData(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // The page can read messages, so nothing but the app's own page may ever load here.
                return !request.getUrl().toString().startsWith(HOME);
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new Bridge(), "SikaAndroid");
        webView.addJavascriptInterface(new Haptics(), "AndroidHaptics");
        setContentView(webView);

        if (savedInstanceState == null) {
            keepSharedText(getIntent());
            // Reopening from the recent apps list hands over the old tap again, so that one is ignored.
            openAdd = cameFromReminder(getIntent()) && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        }
        webView.loadUrl(HOME);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (keepSharedText(intent)) {
            call("sharedArrived()");
        }
        if (cameFromReminder(intent)) {
            openAdd = true;
            call("reminderTapped()");
        }
    }

    private static boolean cameFromReminder(Intent intent) {
        return intent != null && Reminder.ACTION_ADD.equals(intent.getAction());
    }

    private boolean keepSharedText(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction()) || !"text/plain".equals(intent.getType())) {
            return false;
        }
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.trim().isEmpty()) {
            return false;
        }
        sharedText = text.trim();
        return true;
    }

    @Override
    protected void onResume() {
        super.onResume();
        watchMessages();
        call("appResumed()");
    }

    @Override
    protected void onPause() {
        if (smsObserver != null) {
            getContentResolver().unregisterContentObserver(smsObserver);
            smsObserver = null;
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        files.shutdown();
        WebView view = webView;
        webView = null;
        if (view != null) {
            view.destroy();
        }
        super.onDestroy();
    }

    private boolean canReadSms() {
        return checkSelfPermission(Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    private void watchMessages() {
        if (smsObserver != null || !canReadSms()) {
            return;
        }
        smsObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
            @Override
            public void onChange(boolean selfChange) {
                call("messagesChanged()");
            }
        };
        getContentResolver().registerContentObserver(Telephony.Sms.CONTENT_URI, true, smsObserver);
    }

    private void call(final String js) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    // Events can arrive before the page has loaded; the page asks for the same facts when it starts.
                    webView.evaluateJavascript("window.SikaApp && SikaApp." + js, null);
                }
            }
        });
    }

    private static boolean isNight(Configuration now) {
        return (now.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** The bars above and below the page match it: white, or black in dark mode. */
    private void paintBars() {
        String sky = prefs.getString("sky", "auto");
        boolean dusk = "dusk".equals(sky) || ("auto".equals(sky) && isNight(getResources().getConfiguration()));
        int top = dusk ? 0xFF000000 : 0xFFFBFBFC;
        Window window = getWindow();
        window.setStatusBarColor(top);
        int flags = dusk ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 27) {
            window.setNavigationBarColor(top);
            flags |= dusk ? 0 : View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        window.getDecorView().setSystemUiVisibility(flags);
        // Without this the page flashes white before it draws.
        webView.setBackgroundColor(top);
    }

    @Override
    public void onConfigurationChanged(Configuration now) {
        super.onConfigurationChanged(now);
        paintBars();
        call("skyChanged()");
    }

    // A short buzz through the view, so the app needs no vibration permission and follows the phone's own touch feedback setting.
    private class Haptics {
        @JavascriptInterface
        public void trigger(final String type) {
            final int kind = "confirm".equals(type) ? (Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS)
                : (Build.VERSION.SDK_INT >= 27 ? HapticFeedbackConstants.KEYBOARD_PRESS : HapticFeedbackConstants.VIRTUAL_KEY);
            runOnUiThread(new Runnable() { public void run() { webView.performHapticFeedback(kind); } });
        }
    }

    private class Bridge {
        @JavascriptInterface
        public boolean isNight() {
            return MainActivity.isNight(getResources().getConfiguration());
        }

        @JavascriptInterface
        public void setSky(String choice) {
            prefs.edit().putString("sky", choice).apply();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView != null) {
                        paintBars();
                    }
                }
            });
        }

        @JavascriptInterface
        public String reminder() {
            JSONObject o = new JSONObject();
            try {
                o.put("on", prefs.getBoolean("remindOn", false));
                o.put("hour", prefs.getInt("remindHour", 20));
                o.put("min", prefs.getInt("remindMin", 0));
                // Before the first ask on Android 13 and later, "not allowed" only means nobody has asked yet.
                o.put("blocked", !Reminder.allowed(MainActivity.this) && !canAskToNotify());
            } catch (JSONException e) {
                return "{\"on\":false,\"hour\":20,\"min\":0,\"blocked\":false}";
            }
            return o.toString();
        }

        @JavascriptInterface
        public void setReminder(final boolean on, int hour, int min) {
            final boolean was = prefs.getBoolean("remindOn", false);
            prefs.edit().putBoolean("remindOn", on).putInt("remindHour", hour).putInt("remindMin", min).apply();
            Reminder.schedule(MainActivity.this);
            if (!on) {
                Reminder.clear(MainActivity.this);
                return;
            }
            if (!was && !Reminder.allowed(MainActivity.this) && canAskToNotify()) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQUEST_NOTIFY);
                    }
                });
                return;
            }
            call("reminderAnswered()");
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            startSafely(Build.VERSION.SDK_INT >= 26
                    ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
        }

        @JavascriptInterface
        public boolean takeOpenAdd() {
            boolean open = openAdd;
            openAdd = false;
            return open;
        }

        @JavascriptInterface
        public String smsStatus() {
            if (canReadSms()) {
                return "granted";
            }
            boolean asked = prefs.getBoolean("askedSms", false);
            return asked && !shouldShowRequestPermissionRationale(Manifest.permission.READ_SMS) ? "blocked" : "ask";
        }

        @JavascriptInterface
        public void askSms() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    requestPermissions(new String[]{Manifest.permission.READ_SMS}, REQUEST_SMS);
                }
            });
        }

        @JavascriptInterface
        public void openAppSettings() {
            startSafely(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
        }

        /** One page of inbox messages from named senders, oldest first: {rows: [...], more: boolean}. */
        @JavascriptInterface
        public String readSms(String since, int offset, int limit) {
            JSONObject result = new JSONObject();
            JSONArray rows = new JSONArray();
            try {
                result.put("rows", rows);
                result.put("more", false);
                if (!canReadSms()) {
                    return result.put("error", "permission").toString();
                }
                String[] columns = {Telephony.Sms._ID, Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE, Telephony.Sms.SUBSCRIPTION_ID};
                // GLOB keeps ordinary phone numbers out, so private chats are never read.
                String where = Telephony.Sms.DATE + " >= ? AND " + Telephony.Sms.ADDRESS + " GLOB '*[A-Za-z]*'";
                int seen = 0;
                try (Cursor c = getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI, columns, where,
                        new String[]{String.valueOf(Long.parseLong(since))}, Telephony.Sms.DATE + " ASC, " + Telephony.Sms._ID + " ASC")) {
                    if (c == null) {
                        return result.put("error", "inbox").toString();
                    }
                    if (c.moveToPosition(offset)) {
                        do {
                            JSONObject row = new JSONObject();
                            row.put("id", c.getLong(0));
                            row.put("sender", c.getString(1));
                            row.put("body", c.getString(2));
                            row.put("ts", c.getLong(3));
                            row.put("sim", c.isNull(4) ? JSONObject.NULL : String.valueOf(c.getInt(4)));
                            rows.put(row);
                            seen++;
                        } while (seen < limit && c.moveToNext());
                        result.put("more", offset + seen < c.getCount());
                    }
                }
                return result.toString();
            } catch (JSONException | RuntimeException e) {
                return "{\"rows\":[],\"more\":false,\"error\":\"inbox\"}";
            }
        }

        @JavascriptInterface
        public String smsBody(String id) {
            if (!canReadSms()) {
                return "";
            }
            // Only a message from a named sender, like the list: a private chat from a phone number is never read, whatever id is asked for.
            try (Cursor c = getContentResolver().query(ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, Long.parseLong(id)),
                    new String[]{Telephony.Sms.BODY}, Telephony.Sms.ADDRESS + " GLOB '*[A-Za-z]*'", null, null)) {
                return c != null && c.moveToFirst() && c.getString(0) != null ? c.getString(0) : "";
            } catch (RuntimeException e) {
                return "";
            }
        }

        // A profile locked with a PIN keeps its screens out of screenshots, screen recording and the recent apps list.
        @JavascriptInterface
        public void setSecure(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }

        @JavascriptInterface
        public void saveCsv(String name, String text) {
            chooseWhereToSave(REQUEST_CSV, name, "text/csv", text);
        }

        @JavascriptInterface
        public void saveBackup(String name, String text) {
            chooseWhereToSave(REQUEST_BACKUP, name, "application/json", text);
        }

        @JavascriptInterface
        public void linkAutoBackup(String name, String text) {
            chooseWhereToSave(REQUEST_AUTO, name, "application/json", text);
        }

        @JavascriptInterface
        public void unlinkAutoBackup() {
            String uri = prefs.getString("autoUri", null);
            prefs.edit().remove("autoUri").remove("autoName").remove("autoPlace").remove("autoAt").remove("autoOk").apply();
            if (uri != null) {
                try {
                    getContentResolver().releasePersistableUriPermission(Uri.parse(uri),
                            Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                } catch (SecurityException ignored) {
                    // Already released by the system.
                }
            }
        }

        @JavascriptInterface
        public String autoBackup() {
            JSONObject o = new JSONObject();
            try {
                o.put("on", prefs.getString("autoUri", null) != null);
                o.put("name", prefs.getString("autoName", ""));
                o.put("place", prefs.getString("autoPlace", ""));
                o.put("at", prefs.getLong("autoAt", 0));
                o.put("ok", prefs.getBoolean("autoOk", true));
            } catch (JSONException e) {
                return "{\"on\":false}";
            }
            return o.toString();
        }

        @JavascriptInterface
        public void writeAutoBackup(final String text) {
            final String uri = prefs.getString("autoUri", null);
            if (uri == null || files.isShutdown()) {
                return;
            }
            files.execute(new Runnable() {
                @Override
                public void run() {
                    boolean ok = write(Uri.parse(uri), text.getBytes(StandardCharsets.UTF_8));
                    noteAutoBackup(ok);
                    call("fileDone('auto'," + ok + ")");
                }
            });
        }

        @JavascriptInterface
        public void pickBackup() {
            Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            open.addCategory(Intent.CATEGORY_OPENABLE);
            // Drive and some file managers label .json files differently, so the content is checked instead.
            open.setType("*/*");
            startForResultSafely(open, REQUEST_OPEN, "open");
        }

        @JavascriptInterface
        public String takePickedBackup() {
            String text = pickedText;
            pickedText = "";
            return text;
        }

        @JavascriptInterface
        public String takeShared() {
            String text = sharedText;
            sharedText = "";
            return text;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        // An empty result means the dialog was interrupted, not answered.
        if (requestCode == REQUEST_SMS && grantResults.length > 0) {
            prefs.edit().putBoolean("askedSms", true).apply();
            watchMessages();
            call("permissionAnswered()");
        }
        if (requestCode == REQUEST_NOTIFY) {
            boolean yes = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            SharedPreferences.Editor edit = prefs.edit();
            if (grantResults.length > 0) {
                edit.putBoolean("askedNotify", true);
            }
            if (!yes) {
                edit.putBoolean("remindOn", false);
            }
            edit.apply();
            Reminder.schedule(this);
            call("reminderAnswered()");
        }
    }

    private boolean canAskToNotify() {
        String permission = "android.permission.POST_NOTIFICATIONS";
        return Build.VERSION.SDK_INT >= 33 && checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED
                && (!prefs.getBoolean("askedNotify", false) || shouldShowRequestPermissionRationale(permission));
    }

    private void startSafely(final Intent intent) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException ignored) {
                    // No settings screen on this device; the page already shows the steps in words.
                }
            }
        });
    }

    private void startForResultSafely(final Intent intent, final int request, final String kind) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    startActivityForResult(intent, request);
                } catch (ActivityNotFoundException e) {
                    pendingFile(request).delete();
                    call("fileDone('" + kind + "',false)");
                }
            }
        });
    }

    private static String kindOf(int request) {
        return request == REQUEST_CSV ? "csv" : request == REQUEST_BACKUP ? "backup" : request == REQUEST_AUTO ? "link" : "open";
    }

    private void chooseWhereToSave(int request, String name, String mime, String text) {
        // Kept on disk, not in a field, because Android may kill the app while the Save screen is open.
        try (OutputStream out = new FileOutputStream(pendingFile(request))) {
            out.write(text.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            call("fileDone('" + kindOf(request) + "',false)");
            return;
        }
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        save.addCategory(Intent.CATEGORY_OPENABLE);
        save.setType(mime);
        save.putExtra(Intent.EXTRA_TITLE, name);
        startForResultSafely(save, request, kindOf(request));
    }

    private File pendingFile(int request) {
        return new File(getCacheDir(), "pending_" + request);
    }

    @Override
    protected void onActivityResult(final int request, int resultCode, Intent data) {
        super.onActivityResult(request, resultCode, data);
        if (request < REQUEST_CSV || request > REQUEST_OPEN) {
            return;
        }
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            pendingFile(request).delete();
            return;
        }
        final Uri uri = data.getData();
        // Drive may go to the network, so this stays off the screen's thread.
        files.execute(new Runnable() {
            @Override
            public void run() {
                boolean ok;
                if (request == REQUEST_OPEN) {
                    ok = readPicked(uri);
                } else {
                    byte[] bytes = readPending(request);
                    ok = bytes != null && write(uri, bytes);
                    if (request == REQUEST_AUTO && ok) {
                        ok = rememberAutoBackup(uri);
                    }
                }
                call("fileDone('" + kindOf(request) + "'," + ok + ")");
            }
        });
    }

    private byte[] readPending(int request) {
        File file = pendingFile(request);
        try (InputStream in = new FileInputStream(file)) {
            return readAll(in);
        } catch (IOException e) {
            return null;
        } finally {
            file.delete();
        }
    }

    private boolean readPicked(Uri uri) {
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) {
                return false;
            }
            pickedText = new String(readAll(in), StandardCharsets.UTF_8);
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[16384];
        int count;
        while ((count = in.read(buffer)) != -1) {
            if (out.size() + count > MAX_BACKUP_BYTES) {
                throw new IOException("File too large");
            }
            out.write(buffer, 0, count);
        }
        return out.toByteArray();
    }

    private boolean write(Uri uri, byte[] bytes) {
        // "wt" empties the file first. Plain "w" can leave the end of an older, longer backup behind.
        for (String mode : new String[]{"wt", "rwt"}) {
            try (OutputStream out = getContentResolver().openOutputStream(uri, mode)) {
                if (out != null) {
                    out.write(bytes);
                    out.flush();
                    return true;
                }
            } catch (IOException | RuntimeException ignored) {
                // Some storage apps accept only one of the two modes.
            }
        }
        return false;
    }

    private boolean rememberAutoBackup(Uri uri) {
        ContentResolver resolver = getContentResolver();
        try {
            resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (SecurityException e) {
            return false;
        }
        String name = "";
        try (Cursor c = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) {
                name = c.getString(0);
            }
        } catch (RuntimeException ignored) {
            // The name is only for display.
        }
        prefs.edit().putString("autoUri", uri.toString()).putString("autoName", name).putString("autoPlace", placeOf(uri)).apply();
        noteAutoBackup(true);
        return true;
    }

    private void noteAutoBackup(boolean ok) {
        SharedPreferences.Editor edit = prefs.edit().putBoolean("autoOk", ok);
        if (ok) {
            edit.putLong("autoAt", System.currentTimeMillis());
        }
        edit.apply();
    }

    private static String placeOf(Uri uri) {
        String host = uri.getAuthority() == null ? "" : uri.getAuthority();
        if (host.startsWith("com.google.android.apps.docs")) {
            return "Google Drive";
        }
        if (host.startsWith("com.android.providers.downloads")) {
            return "Downloads on this phone";
        }
        if (host.startsWith("com.android.externalstorage")) {
            return "this phone";
        }
        return host.contains("onedrive") || host.contains("skydrive") ? "OneDrive" : host.contains("dropbox") ? "Dropbox" : "";
    }

    @Override
    public void onBackPressed() {
        webView.evaluateJavascript("!!(window.SikaApp && SikaApp.back())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) {
                    finish();
                }
            }
        });
    }
}
