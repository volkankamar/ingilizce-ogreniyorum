package com.lifecards.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Hatırlatmaları uygulama kapalıyken de bildirir. Liste cihazda durur: [{id,at,title,body,url}] */
public class Reminders extends BroadcastReceiver {
    static final String CHANNEL = "reminders", FIRE = "com.lifecards.app.FIRE";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("reminders", Context.MODE_PRIVATE); }

    static PendingIntent alarm(Context c, String id) {
        Intent i = new Intent(c, Reminders.class).setAction(FIRE).setData(Uri.fromParts("reminder", id, null));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Eski alarmları kaldırır, yeni listeyi kurar. Geçmişte kalan ama bildirilmemişler hemen çalar. */
    static synchronized void set(Context c, String json) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray old = new JSONArray(prefs(c).getString("list", "[]"));
            for (int i = 0; i < old.length(); i++) am.cancel(alarm(c, old.getJSONObject(i).getString("id")));
            JSONArray list = new JSONArray(json);
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US);
            for (int i = 0; i < list.length() && i < 200; i++) {
                JSONObject r = list.getJSONObject(i);
                Date at = f.parse(r.getString("at"));
                if (at != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTime(), alarm(c, r.getString("id")));
            }
            prefs(c).edit().putString("list", list.toString()).apply();
        } catch (Exception e) { android.util.Log.w("LifeCards", e); }
    }

    @Override
    public void onReceive(Context c, Intent in) {
        if (!FIRE.equals(in.getAction())) { set(c, prefs(c).getString("list", "[]")); return; }
        String id = in.getData() == null ? "" : in.getData().getSchemeSpecificPart();
        synchronized (Reminders.class) {
            try {
                JSONArray list = new JSONArray(prefs(c).getString("list", "[]")), rest = new JSONArray();
                for (int i = 0; i < list.length(); i++) {
                    JSONObject r = list.getJSONObject(i);
                    if (id.equals(r.getString("id"))) show(c, r); else rest.put(r);
                }
                prefs(c).edit().putString("list", rest.toString()).apply();
            } catch (Exception e) { android.util.Log.w("LifeCards", e); }
        }
    }

    private static void show(Context c, JSONObject r) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "LifeCards", NotificationManager.IMPORTANCE_HIGH));
            b = new Notification.Builder(c, CHANNEL);
        } else b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        String id = r.optString("id");
        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).putExtra("hash", r.optString("url"))
            .setData(Uri.fromParts("card", id, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        nm.notify(id, 1, b.setSmallIcon(R.drawable.ic_bell).setColor(0xFF4B3B78).setContentTitle(r.optString("title")).setContentText(r.optString("body")).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }
}
