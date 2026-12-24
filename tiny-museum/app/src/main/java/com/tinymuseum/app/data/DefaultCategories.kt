package com.tinymuseum.app.data

import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import com.tinymuseum.app.R

enum class BuiltinCategory(val id: String, @param:StringRes val label: Int, val icon: String) {
    DRAWINGS("drawings", R.string.cat_drawings, "palette"),
    SCHOOL("school", R.string.cat_school, "school"),
    CRAFTS("crafts", R.string.cat_crafts, "content_cut"),
    ACHIEVEMENTS("achievements", R.string.cat_achievements, "trophy"),
    CERTIFICATES("certificates", R.string.cat_certificates, "workspace_premium"),
    MEDALS("medals", R.string.cat_medals, "military_tech"),
    FIRSTS("firsts", R.string.cat_firsts, "footprint"),
    BIRTHDAYS("birthdays", R.string.cat_birthdays, "cake"),
    FUNNY("funny", R.string.cat_funny, "sentiment_very_satisfied"),
    SPECIAL("special", R.string.cat_special, "celebration"),
    TRAVEL("travel", R.string.cat_travel, "flight_takeoff"),
    SPORTS("sports", R.string.cat_sports, "sports_basketball"),
    FAMILY("family", R.string.cat_family, "family_restroom"),
    TEACHERS("teachers", R.string.cat_teachers, "edit_note"),
    DREAMS("dreams", R.string.cat_dreams, "cloud"),
    AUDIO("audio", R.string.cat_audio, "mic"),
    VIDEO("video", R.string.cat_video, "videocam"),
    ;

    fun toEntity() = Category(id = id, icon = icon, sortOrder = ordinal, updatedAt = 0)

    companion object {
        private val byId = entries.associateBy { it.id }
        fun of(id: String?): BuiltinCategory? = byId[id]

        /** Müze duvarında varsayılan olarak sergilenen "eser" kategorileri. */
        val ARTWORK = setOf(DRAWINGS.id, CRAFTS.id)
        val PRIZES = setOf(ACHIEVEMENTS.id, CERTIFICATES.id, MEDALS.id, SPORTS.id)
    }
}

/** Kategori simgeleri: veritabanında ad olarak saklanır, burada çizime çevrilir. */
val CATEGORY_ICONS: Map<String, Int> = linkedMapOf(
    "folder" to R.drawable.ic_folder,
    "star" to R.drawable.ic_star,
    "favorite" to R.drawable.ic_favorite,
    "music_note" to R.drawable.ic_music_note,
    "image" to R.drawable.ic_image,
    "auto_stories" to R.drawable.ic_auto_stories,
    "palette" to R.drawable.ic_palette,
    "school" to R.drawable.ic_school,
    "content_cut" to R.drawable.ic_content_cut,
    "trophy" to R.drawable.ic_trophy,
    "workspace_premium" to R.drawable.ic_workspace_premium,
    "military_tech" to R.drawable.ic_military_tech,
    "footprint" to R.drawable.ic_footprint,
    "cake" to R.drawable.ic_cake,
    "sentiment_very_satisfied" to R.drawable.ic_sentiment_very_satisfied,
    "celebration" to R.drawable.ic_celebration,
    "flight_takeoff" to R.drawable.ic_flight_takeoff,
    "sports_basketball" to R.drawable.ic_sports_basketball,
    "family_restroom" to R.drawable.ic_family_restroom,
    "edit_note" to R.drawable.ic_edit_note,
    "cloud" to R.drawable.ic_cloud,
    "mic" to R.drawable.ic_mic,
    "videocam" to R.drawable.ic_videocam,
)

@DrawableRes
fun Category.iconRes(): Int = CATEGORY_ICONS[icon] ?: R.drawable.ic_folder

fun Category.displayName(string: (Int) -> String): String =
    customName ?: BuiltinCategory.of(id)?.let { string(it.label) } ?: id
