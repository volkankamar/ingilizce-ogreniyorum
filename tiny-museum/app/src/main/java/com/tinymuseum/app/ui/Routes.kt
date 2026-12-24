package com.tinymuseum.app.ui

import com.tinymuseum.app.domain.MemoryFilter
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable object HomeRoute
@Serializable data class ChildEditRoute(val id: String? = null)
@Serializable data class ChildMuseumRoute(val id: String)
@Serializable data class GalleryRoute(val childId: String? = null)
@Serializable data class MemoriesRoute(val title: String? = null, val filter: String? = null, val search: Boolean = false)
@Serializable data class MemoryRoute(val id: String)
@Serializable data class MemoryEditRoute(val id: String? = null, val childId: String? = null, val categoryId: String? = null)
@Serializable data class ViewerRoute(val memoryId: String, val index: Int = 0)
@Serializable data class CompareRoute(val childId: String? = null)
@Serializable data class YearsRoute(val childId: String? = null)
@Serializable data class CapsulesRoute(val childId: String? = null)
@Serializable data class CapsuleEditRoute(val id: String? = null, val childId: String? = null)
@Serializable data class CapsuleRoute(val id: String)
@Serializable data class BookRoute(val childId: String? = null, val year: Int? = null, val memoryIds: List<String> = emptyList())
@Serializable object SettingsRoute
@Serializable object CategoriesRoute

fun MemoryFilter.route(title: String? = null) = MemoriesRoute(title, Json.encodeToString(MemoryFilter.serializer(), this))
fun MemoriesRoute.decodeFilter(): MemoryFilter = filter?.let { Json.decodeFromString(MemoryFilter.serializer(), it) } ?: MemoryFilter()
