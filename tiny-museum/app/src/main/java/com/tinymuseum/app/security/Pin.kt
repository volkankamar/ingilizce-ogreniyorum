package com.tinymuseum.app.security

import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** PIN hiçbir zaman düz metin saklanmaz; tuzlanmış PBKDF2 özeti tutulur. */
object Pin {
    private const val ITERATIONS = 120_000

    fun hash(pin: String): String {
        val salt = ByteArray(16).also(SecureRandom()::nextBytes)
        val enc = Base64.getEncoder()
        return enc.encodeToString(salt) + ":" + enc.encodeToString(derive(pin, salt))
    }

    fun verify(pin: String, stored: String): Boolean = runCatching {
        val (salt, hash) = stored.split(':').map { Base64.getDecoder().decode(it) }
        MessageDigest.isEqual(hash, derive(pin, salt))
    }.getOrDefault(false)

    private fun derive(pin: String, salt: ByteArray): ByteArray =
        SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(PBEKeySpec(pin.toCharArray(), salt, ITERATIONS, 256)).encoded
}
