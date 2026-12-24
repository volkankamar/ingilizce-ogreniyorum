package com.tinymuseum.app.reminder

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.tinymuseum.app.MainActivity
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.domain.OnThisDay
import com.tinymuseum.app.domain.localized
import com.tinymuseum.app.domain.pastLabel
import java.time.DayOfWeek
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.TemporalAdjusters
import java.util.concurrent.TimeUnit

/** Haftada bir (pazar 19:00 civarı) telefonun kendi içinde üretilen bildirim. İnternet kullanmaz. */
object WeeklyReminder {
    private const val WORK = "weekly-memory"
    const val CHANNEL = "memories"

    fun schedule(context: Context, enabled: Boolean, now: LocalDateTime = LocalDateTime.now()) {
        val manager = WorkManager.getInstance(context)
        if (!enabled) {
            manager.cancelUniqueWork(WORK)
            return
        }
        val request = PeriodicWorkRequestBuilder<ReminderWorker>(7, TimeUnit.DAYS)
            .setInitialDelay(untilNext(now).toMinutes(), TimeUnit.MINUTES)
            .build()
        manager.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, request)
    }

    fun untilNext(now: LocalDateTime): Duration {
        val time = LocalTime.of(19, 0)
        var next = now.toLocalDate().with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY)).atTime(time)
        if (!next.isAfter(now)) next = next.plusWeeks(1)
        return Duration.between(now, next)
    }
}

class ReminderWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val app = applicationContext as TinyMuseumApp
        if (!app.settings.value.weeklyReminder) return Result.success()
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(app, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return Result.success()

        val past = OnThisDay.pick(app.repository.allMemories(), LocalDate.now()).firstOrNull() ?: return Result.success()
        val text = app.localized()
        val manager = app.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(WeeklyReminder.CHANNEL, text.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_DEFAULT),
        )
        // Uygulama kilidi açıksa kilit ekranında ve bildirimde anının adı gösterilmez.
        val body = if (app.settings.value.lockEnabled) text.getString(R.string.reminder_private) else past.item.memory.title
        val open = Intent(app, MainActivity::class.java)
            .putExtra(MainActivity.EXTRA_MEMORY_ID, past.item.memory.id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        manager.notify(
            1,
            NotificationCompat.Builder(app, WeeklyReminder.CHANNEL)
                .setSmallIcon(R.drawable.ic_museum)
                .setContentTitle(text.pastLabel(past))
                .setContentText(body)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(app, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
                .build(),
        )
        return Result.success()
    }
}
