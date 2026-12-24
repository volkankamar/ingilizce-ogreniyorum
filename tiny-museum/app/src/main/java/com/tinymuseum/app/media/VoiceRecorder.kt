package com.tinymuseum.app.media

import android.content.Context
import android.media.MediaRecorder
import android.os.Build
import java.io.File

/** Android'in kendi ses kaydedicisi; AAC/M4A, konuşma için yeterince yüksek kalite. */
class VoiceRecorder(private val context: Context) {
    private var recorder: MediaRecorder? = null
    var file: File? = null
        private set

    val isRecording: Boolean get() = recorder != null

    fun start(target: File) {
        check(recorder == null)
        @Suppress("DEPRECATION")
        val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(context) else MediaRecorder()
        try {
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioSamplingRate(44_100)
            r.setAudioEncodingBitRate(128_000)
            r.setOutputFile(target.path)
            r.prepare()
            r.start()
            recorder = r
            file = target
        } catch (e: Exception) {
            r.release()
            target.delete()
            throw e
        }
    }

    /** Kaydı bitirir; bir şey kaydedilemediyse (örn. anında durdurma) null döner. */
    fun stop(): File? {
        val r = recorder ?: return null
        recorder = null
        val ok = runCatching { r.stop() }.isSuccess
        r.release()
        return file.takeIf { ok } ?: run { file?.delete(); null }
    }
}
