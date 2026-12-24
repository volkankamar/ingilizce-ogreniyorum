package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.tinymuseum.app.R
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.MemoryFilter
import com.tinymuseum.app.domain.OnThisDay
import com.tinymuseum.app.domain.PastMemory
import com.tinymuseum.app.domain.formatAge
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.domain.pastLabel
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.CapsulesRoute
import com.tinymuseum.app.ui.ChildEditRoute
import com.tinymuseum.app.ui.ChildMuseumRoute
import com.tinymuseum.app.ui.GalleryRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoriesRoute
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.MemoryRoute
import com.tinymuseum.app.ui.SettingsRoute
import com.tinymuseum.app.ui.YearsRoute
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MemoryCard
import com.tinymuseum.app.ui.components.MemoryCover
import com.tinymuseum.app.ui.components.MuseumCard
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.SectionTitle
import com.tinymuseum.app.ui.route
import com.tinymuseum.app.ui.theme.childTint
import java.time.LocalDate

private const val BACKUP_REMINDER_DAYS = 30L

@Composable
fun HomeScreen(go: (Any) -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val today = LocalDate.now()
    val past = remember(museum.memories, today) { OnThisDay.pick(museum.memories, today) }
    val recent = remember(museum.memories) { museum.memories.sortedByDescending { it.memory.createdAt }.take(12) }
    val favorites = remember(museum.memories) { museum.memories.filter { it.memory.favorite }.take(12) }
    val settings by LocalApp.current.settings.flow.collectAsStateWithLifecycle()

    Scaffold(
        floatingActionButton = {
            if (museum.children.isNotEmpty()) ExtendedFloatingActionButton(
                { go(MemoryEditRoute()) }, containerColor = MaterialTheme.colorScheme.primary, contentColor = MaterialTheme.colorScheme.onPrimary,
            ) { Ic(R.drawable.ic_add); Spacer(Modifier.width(8.dp)); Text(stringResource(R.string.add_memory)) }
        },
    ) { padding ->
        val favoritesTitle = stringResource(R.string.room_favorites)
        LazyColumn(
            Modifier.fillMaxSize(), contentPadding = PaddingValues(top = padding.calculateTopPadding() + 8.dp, bottom = padding.calculateBottomPadding() + 96.dp),
            verticalArrangement = Arrangement.spacedBy(26.dp),
        ) {
            item(key = "header") {
                Row(Modifier.fillMaxWidth().padding(start = ScreenPadding, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Image(painterResource(R.drawable.logo), null, Modifier.size(58.dp))
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Tiny Museum", style = MaterialTheme.typography.headlineLarge, maxLines = 1)
                        Text(stringResource(R.string.slogan), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    IconButton({ go(MemoriesRoute(search = true)) }) { Ic(R.drawable.ic_search, stringResource(R.string.search)) }
                    IconButton({ go(SettingsRoute) }) { Ic(R.drawable.ic_settings, stringResource(R.string.settings)) }
                }
            }
            item(key = "children") {
                LazyRow(contentPadding = PaddingValues(horizontal = ScreenPadding), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    items(museum.children, key = { it.id }) { child -> ChildCard(child, museum.memoriesOf(child.id).size, Modifier.width(172.dp)) { go(ChildMuseumRoute(child.id)) } }
                    item {
                        MuseumCard(Modifier.width(96.dp), { go(ChildEditRoute()) }, MaterialTheme.colorScheme.surfaceContainer) {
                            Column(Modifier.height(CHILD_CARD_HEIGHT).padding(10.dp), Arrangement.Center, Alignment.CenterHorizontally) {
                                Ic(R.drawable.ic_add, tint = MaterialTheme.colorScheme.primary)
                                Text(stringResource(R.string.add_child), style = MaterialTheme.typography.labelMedium, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                            }
                        }
                    }
                }
            }
            if (needsBackup(museum.memories, settings.lastBackupAt)) item(key = "backup") {
                MuseumCard(Modifier.padding(horizontal = ScreenPadding).fillMaxWidth(), { go(SettingsRoute) }, MaterialTheme.colorScheme.tertiaryContainer) {
                    Row(Modifier.padding(16.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
                        Ic(R.drawable.ic_backup)
                        Column { Text(stringResource(R.string.backup_nudge_title), style = MaterialTheme.typography.titleSmall); Text(stringResource(R.string.backup_nudge_text), style = MaterialTheme.typography.bodySmall) }
                    }
                }
            }
            past.firstOrNull()?.let { first ->
                item(key = "past") {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        SectionTitle(stringResource(R.string.past_title))
                        if (past.size == 1) PastCard(first, Modifier.padding(horizontal = ScreenPadding).fillMaxWidth()) { go(MemoryRoute(first.item.memory.id)) }
                        else LazyRow(contentPadding = PaddingValues(horizontal = ScreenPadding), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                            items(past.take(10), key = { it.item.memory.id }) { p -> PastCard(p, Modifier.width(310.dp)) { go(MemoryRoute(p.item.memory.id)) } }
                        }
                    }
                }
            }
            item(key = "rooms") {
                Column(Modifier.padding(horizontal = ScreenPadding), Arrangement.spacedBy(12.dp)) {
                    val rooms = listOf(
                        Room(R.drawable.ic_museum, R.string.room_gallery, R.string.room_gallery_sub) { go(GalleryRoute()) },
                        Room(R.drawable.ic_history, R.string.room_time, R.string.room_time_sub) { go(MemoriesRoute()) },
                        Room(R.drawable.ic_calendar_month, R.string.room_years, R.string.room_years_sub) { go(YearsRoute()) },
                        Room(R.drawable.ic_favorite, R.string.room_favorites, R.string.room_favorites_sub) { go(MemoryFilter(favoritesOnly = true).route(favoritesTitle)) },
                        Room(R.drawable.ic_auto_stories, R.string.room_book, R.string.room_book_sub) { go(BookRoute()) },
                        Room(R.drawable.ic_hourglass_top, R.string.room_capsule, R.string.room_capsule_sub) { go(CapsulesRoute()) },
                    )
                    rooms.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) { pair.forEach { RoomCard(it, Modifier.weight(1f)) } }
                    }
                }
            }
            if (recent.isEmpty()) item(key = "empty") {
                EmptyState(R.drawable.ic_palette, stringResource(R.string.empty_home_title), stringResource(R.string.empty_home_text))
            } else item(key = "recent") { MemoryRow(stringResource(R.string.recent), recent, go) { go(MemoriesRoute()) } }
            if (favorites.isNotEmpty()) item(key = "favorites") {
                MemoryRow(stringResource(R.string.room_favorites), favorites, go) { go(MemoryFilter(favoritesOnly = true).route(favoritesTitle)) }
            }
        }
    }
}

/** Uygulama silinirse veriler de silinir; bu yüzden uzun süre yedeklenmemiş yeni anılar hatırlatılır. */
private fun needsBackup(memories: List<MemoryWithMedia>, lastBackup: Long): Boolean {
    val fresh = memories.count { it.memory.updatedAt > lastBackup }
    val oldEnough = System.currentTimeMillis() - lastBackup > BACKUP_REMINDER_DAYS * 24 * 3600 * 1000
    return fresh >= 5 && oldEnough
}

private val CHILD_CARD_HEIGHT = 208.dp

@Composable
private fun ChildCard(child: Child, count: Int, modifier: Modifier, onClick: () -> Unit) {
    val tint = childTint(child.color)
    val context = LocalContext.current
    MuseumCard(modifier, onClick) {
        Column(
            Modifier.height(CHILD_CARD_HEIGHT).fillMaxWidth().background(Brush.verticalGradient(listOf(tint.main, tint.soft))).padding(14.dp),
            Arrangement.Center, Alignment.CenterHorizontally,
        ) {
            ChildAvatar(child, 92.dp)
            Spacer(Modifier.height(10.dp))
            Text(child.name, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                Ages.at(child.birthDate, LocalDate.now())?.let { context.formatAge(it) } ?: stringResource(R.string.birth_missing),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.8f),
            )
            Text(pluralStringResource(R.plurals.memory_count, count, count), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.8f))
        }
    }
}

@Composable
private fun PastCard(past: PastMemory, modifier: Modifier, onClick: () -> Unit) {
    val context = LocalContext.current
    MuseumCard(modifier, onClick) {
        Box {
            MemoryCover(past.item, Modifier.fillMaxWidth().aspectRatio(1.55f))
            Column(
                Modifier.align(Alignment.BottomStart).fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xD9201812)))).padding(start = 18.dp, end = 18.dp, top = 44.dp, bottom = 14.dp),
            ) {
                Text(context.pastLabel(past), style = MaterialTheme.typography.labelLarge, color = Color(0xFFF3DDBF))
                Text(past.item.memory.title, style = MaterialTheme.typography.headlineSmall, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(
                    listOfNotNull(LocalMuseum.current.childById[past.item.memory.childId]?.name, context.formatDate(past.item.memory.date)).joinToString(" · "),
                    style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.9f),
                )
            }
        }
    }
}

private class Room(val icon: Int, val title: Int, val subtitle: Int, val onClick: () -> Unit)

@Composable
private fun RoomCard(room: Room, modifier: Modifier) = MuseumCard(modifier, room.onClick) {
    Row(Modifier.fillMaxWidth().height(84.dp).padding(horizontal = 12.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
        Box(Modifier.size(42.dp).clip(MaterialTheme.shapes.small).background(MaterialTheme.colorScheme.primaryContainer), Alignment.Center) {
            Ic(room.icon, modifier = Modifier.size(23.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
        }
        Column {
            Text(stringResource(room.title), style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(stringResource(room.subtitle), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
fun MemoryRow(title: String, items: List<MemoryWithMedia>, go: (Any) -> Unit, showChild: Boolean = true, onAll: () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    SectionTitle(title, action = stringResource(R.string.see_all), onAction = onAll)
    LazyRow(contentPadding = PaddingValues(horizontal = ScreenPadding), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        items(items, key = { it.memory.id }) { MemoryCard(it, { go(MemoryRoute(it.memory.id)) }, Modifier.widthIn(max = 160.dp), showChild = showChild) }
    }
}
