package com.tinymuseum.app.backup

import java.io.DataInputStream
import java.io.EOFException
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.nio.ByteBuffer
import java.security.GeneralSecurityException
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

class WrongPasswordException : IOException("Wrong password or damaged backup")

/**
 * Parolalı yedek biçimi: MAGIC | tuz(16) | nonce öneki(7) | [uzunluk(4) | AES-256-GCM parça]...
 *
 * Android'in GCM uygulaması tüm veriyi bellekte topladığı için büyük videolu yedekler tek
 * parça şifrelenemez. 1 MB'lık parçaların nonce'u sıra numarasını ve "son parça" bayrağını
 * içerir; parçaların yer değiştirmesi veya dosyanın sondan kesilmesi böylece fark edilir.
 */
object ChunkedCrypto {
    val MAGIC = "TMBACKUP1".toByteArray(Charsets.US_ASCII)
    private const val ITERATIONS = 210_000
    private const val CHUNK = 1 shl 20
    private const val TAG_BYTES = 16

    private fun key(password: CharArray, salt: ByteArray) = SecretKeySpec(
        SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(PBEKeySpec(password, salt, ITERATIONS, 256)).encoded, "AES",
    )

    private fun cipher(mode: Int, key: SecretKeySpec, prefix: ByteArray, index: Int, last: Boolean) =
        Cipher.getInstance("AES/GCM/NoPadding").apply {
            val nonce = ByteBuffer.allocate(12).put(prefix).putInt(index).put(if (last) 1 else 0).array()
            init(mode, key, GCMParameterSpec(128, nonce))
        }

    fun encrypt(out: OutputStream, password: CharArray): OutputStream {
        val random = SecureRandom()
        val salt = ByteArray(16).also(random::nextBytes)
        val prefix = ByteArray(7).also(random::nextBytes)
        val key = key(password, salt)
        out.write(MAGIC); out.write(salt); out.write(prefix)
        return object : OutputStream() {
            private val buffer = ByteArray(CHUNK)
            private var size = 0
            private var index = 0
            private var closed = false

            override fun write(b: Int) = write(byteArrayOf(b.toByte()), 0, 1)
            override fun write(b: ByteArray, off: Int, len: Int) {
                var from = off
                var left = len
                while (left > 0) {
                    if (size == CHUNK) flushChunk(last = false)
                    val n = minOf(left, CHUNK - size)
                    System.arraycopy(b, from, buffer, size, n)
                    size += n; from += n; left -= n
                }
            }

            private fun flushChunk(last: Boolean) {
                val sealed = cipher(Cipher.ENCRYPT_MODE, key, prefix, index++, last).doFinal(buffer, 0, size)
                out.write(ByteBuffer.allocate(4).putInt(sealed.size).array())
                out.write(sealed)
                size = 0
            }

            override fun close() {
                if (closed) return
                closed = true
                flushChunk(last = true)
                out.close()
            }
        }
    }

    /** [input], MAGIC okunduktan sonraki konumda olmalıdır. */
    fun decrypt(input: InputStream, password: CharArray): InputStream {
        val data = DataInputStream(input)
        val salt = ByteArray(16).also(data::readFully)
        val prefix = ByteArray(7).also(data::readFully)
        val key = key(password, salt)
        return object : InputStream() {
            private var chunk = ByteArray(0)
            private var pos = 0
            private var index = 0
            private var finished = false

            private fun fill(): Boolean {
                while (pos == chunk.size) {
                    if (finished) return false
                    val length = try { data.readInt() } catch (e: EOFException) { throw IOException("Truncated backup", e) }
                    if (length !in TAG_BYTES..CHUNK + TAG_BYTES) throw IOException("Damaged backup")
                    val sealed = ByteArray(length).also(data::readFully)
                    chunk = open(sealed)
                    pos = 0
                    index++
                }
                return true
            }

            private fun open(sealed: ByteArray): ByteArray {
                try {
                    return cipher(Cipher.DECRYPT_MODE, key, prefix, index, false).doFinal(sealed)
                } catch (_: GeneralSecurityException) {
                    // Sıradan parça değilse yalnızca son parça olabilir.
                }
                try {
                    return cipher(Cipher.DECRYPT_MODE, key, prefix, index, true).doFinal(sealed).also { finished = true }
                } catch (_: GeneralSecurityException) {
                    throw if (index == 0) WrongPasswordException() else IOException("Damaged backup")
                }
            }

            override fun read(): Int = if (fill()) chunk[pos++].toInt() and 0xff else -1
            override fun read(b: ByteArray, off: Int, len: Int): Int {
                if (len == 0) return 0
                if (!fill()) return -1
                val n = minOf(len, chunk.size - pos)
                System.arraycopy(chunk, pos, b, off, n)
                pos += n
                return n
            }

            override fun close() = data.close()
        }
    }
}
