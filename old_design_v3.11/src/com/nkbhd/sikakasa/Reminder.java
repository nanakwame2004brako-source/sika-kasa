package com.nkbhd.sikakasa;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;

/** One notification a day at the chosen time. It never shows an amount, because a lock screen is public. */
public class Reminder extends BroadcastReceiver {
    static final String ACTION_ADD = "com.nkbhd.sikakasa.ADD";
    private static final String ACTION_REMIND = "com.nkbhd.sikakasa.REMIND";
    private static final String CHANNEL = "reminder";
    private static final int ID = 1;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!prefs(context).getBoolean("remindOn", false)) {
            return;
        }
        if (ACTION_REMIND.equals(intent.getAction())) {
            show(context);
        }
        // Android drops alarms on a restart or an update, and a clock change moves them. Each of those ends up here.
        schedule(context);
    }

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("sika", Context.MODE_PRIVATE);
    }

    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context, 0, new Intent(context, Reminder.class).setAction(ACTION_REMIND),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(alarm);
        SharedPreferences prefs = prefs(context);
        if (!prefs.getBoolean("remindOn", false)) {
            return;
        }
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, prefs.getInt("remindHour", 20));
        next.set(Calendar.MINUTE, prefs.getInt("remindMin", 0));
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) {
            next.add(Calendar.DAY_OF_YEAR, 1);
        }
        // Not exact on purpose: an exact alarm needs one more permission, and a few minutes do not matter here.
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), alarm);
    }

    static boolean allowed(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) {
            return false;
        }
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
            return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
        }
        return true;
    }

    private static void show(Context context) {
        if (!allowed(context)) {
            return;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        Notification.Builder note;
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Daily reminder", NotificationManager.IMPORTANCE_DEFAULT));
            note = new Notification.Builder(context, CHANNEL);
        } else {
            note = new Notification.Builder(context);
        }
        Intent add = new Intent(context, MainActivity.class).setAction(ACTION_ADD).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        note.setSmallIcon(R.drawable.ic_stat)
                .setColor(0xFFB9791A)
                .setContentTitle("What did you spend today?")
                .setContentText("Log the cash before you forget it.")
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(context, 1, add, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.notify(ID, note.build());
    }

    static void clear(Context context) {
        context.getSystemService(NotificationManager.class).cancel(ID);
    }
}
