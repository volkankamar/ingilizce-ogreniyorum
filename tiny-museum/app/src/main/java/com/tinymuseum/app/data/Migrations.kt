package com.tinymuseum.app.data

import androidx.room.migration.Migration

/**
 * Uygulama güncellenirken anıların korunması için veritabanı geçişleri.
 *
 * Tabloları değiştirdiğinizde:
 *  1. MuseumDatabase'deki `version` değerini 1 artırın.
 *  2. Buraya bir geçiş ekleyin. Örnek:
 *
 *     val MIGRATION_1_2 = object : Migration(1, 2) {
 *         override fun migrate(db: SupportSQLiteDatabase) {
 *             db.execSQL("ALTER TABLE memories ADD COLUMN place TEXT NOT NULL DEFAULT ''")
 *         }
 *     }
 *
 *  3. Geçişi aşağıdaki listeye ekleyin.
 *
 * Her sürümün şeması app/schemas/ klasöründe saklanır; bu dosyaları silmeyin.
 */
val MIGRATIONS: Array<Migration> = emptyArray()
