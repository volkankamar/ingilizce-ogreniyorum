package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tinymuseum.app.R
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.MemoryFilter
import com.tinymuseum.app.domain.formatAge
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.CapsulesRoute
import com.tinymuseum.app.ui.ChildEditRoute
import com.tinymuseum.app.ui.CompareRoute
import com.tinymuseum.app.ui.GalleryRoute
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.YearsRoute
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MemoryCover
import com.tinymuseum.app.ui.components.MuseumCard
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.SectionTitle
import com.tinymuseum.app.ui.route
import com.tinymuseum.app.ui.theme.childTint
import java.time.LocalDate

/** Bir çocuğun müzesinin girişi. */
@Composable
fun ChildMuseumScreen(childId: String, go: (Any) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val child = museum.childById[childId] ?: return
    val tint = childTint(child.color)
    val memories = remember(museum.memories, childId) { museum.memoriesOf(childId) }
    val byCategory = remember(memories) { memories.groupBy { it.memory.categoryId } }

    ScreenScaffold(
        stringResource(R.string.child_museum_title, child.name), onBack,
        actions = { IconButton({ go(ChildEditRoute(childId)) }) { Ic(R.drawable.ic_edit, stringResource(R.string.child_edit)) } },
        floating = {
            ExtendedFloatingActionButton({ go(MemoryEditRoute(childId = childId)) }, containerColor = tint.strong, contentColor = tint.onStrong) {
                Ic(R.drawable.ic_add); Text("  " + stringResource(R.string.add_memory))
            }
        },
    ) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(top = padding.calculateTopPadding()), contentPadding = PaddingValues(bottom = padding.calculateBottomPadding() + 96.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
            item {
                MuseumCard(Modifier.padding(horizontal = ScreenPadding, vertical = 4.dp).fillMaxWidth()) {
                    Column(
                        Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(tint.main, tint.soft))).padding(22.dp),
                        Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally,
                    ) {
                        ChildAvatar(child, 104.dp)
                        Text(child.name, style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center)
                        Text(
                            listOfNotNull(
                                Ages.at(child.birthDate, LocalDate.now())?.let { context.formatAge(it) },
                                pluralStringResource(R.plurals.memory_count, memories.size, memories.size),
                            ).joinToString("  ·  "),
                            style = MaterialTheme.typography.bodyMedium,
                        )
                        if (child.about.isNotBlank()) Text(child.about, Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
                        if (child.interests.isNotBlank()) Text("✦ " + child.interests, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                        Button({ go(GalleryRoute(childId)) }, Modifier.padding(top = 8.dp), colors = ButtonDefaults.buttonColors(tint.strong, tint.onStrong)) {
                            Ic(R.drawable.ic_museum); Text("  " + stringResource(R.string.enter_gallery))
                        }
                    }
                }
            }
            item {
                FlowRow(Modifier.padding(horizontal = ScreenPadding), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(4.dp)) {
                    Shortcut(R.drawable.ic_history, R.string.room_time) { go(MemoryFilter(childId = childId).route()) }
                    Shortcut(R.drawable.ic_compare, R.string.compare) { go(CompareRoute(childId)) }
                    Shortcut(R.drawable.ic_calendar_month, R.string.room_years) { go(YearsRoute(childId)) }
                    Shortcut(R.drawable.ic_hourglass_top, R.string.room_capsule) { go(CapsulesRoute(childId)) }
                    Shortcut(R.drawable.ic_auto_stories, R.string.room_book) { go(BookRoute(childId)) }
                }
            }
            if (memories.isEmpty()) item { EmptyState(R.drawable.ic_museum, stringResource(R.string.empty_museum_title), stringResource(R.string.empty_museum_text, child.name)) }
            else {
                item { MemoryRow(stringResource(R.string.recent), memories.sortedByDescending { it.memory.createdAt }.take(12), go, showChild = false) { go(MemoryFilter(childId = childId).route()) } }
                item { SectionTitle(stringResource(R.string.collections)) }
                val rows = museum.categories.mapNotNull { c -> byCategory[c.id]?.let { c to it } }.chunked(2)
                items(rows.size) { i ->
                    Row(Modifier.padding(horizontal = ScreenPadding), Arrangement.spacedBy(12.dp)) {
                        rows[i].forEach { (category, items) ->
                            val name = category.displayName(context::getString)
                            MuseumCard(Modifier.weight(1f), { go(MemoryFilter(childId = childId, categoryIds = setOf(category.id)).route(name)) }) {
                                Row(Modifier.height(82.dp), verticalAlignment = Alignment.CenterVertically) {
                                    MemoryCover(items.first(), Modifier.size(68.dp, 82.dp))
                                    Column(Modifier.padding(10.dp)) {
                                        Text(name, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Ic(category.iconRes(), modifier = Modifier.size(15.dp), tint = tint.strong)
                                            Text(" ${items.size}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                            }
                        }
                        if (rows[i].size == 1) androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun Shortcut(icon: Int, label: Int, onClick: () -> Unit) = OutlinedButton(onClick, contentPadding = PaddingValues(horizontal = 14.dp)) {
    Ic(icon, modifier = Modifier.size(18.dp)); Text("  " + stringResource(label))
}

/** Çocuk seçici; tek çocuk varsa gösterilmez. */
@Composable
fun ChildChips(selected: String?, onSelect: (String?) -> Unit, modifier: Modifier = Modifier, allowAll: Boolean = false) {
    val children = LocalMuseum.current.children
    if (children.size < 2) return
    LazyRow(modifier, contentPadding = PaddingValues(horizontal = ScreenPadding), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (allowAll) item { FilterChip(selected == null, { onSelect(null) }, { Text(stringResource(R.string.all)) }) }
        items(children, key = { it.id }) { child ->
            FilterChip(selected == child.id, { onSelect(child.id) }, { Text(child.name) }, leadingIcon = { ChildAvatar(child, 24.dp) })
        }
    }
}

/** Yıllık koleksiyonlar: her yıl bir kapak. */
@Composable
fun YearsScreen(initialChild: String?, go: (Any) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    var childId by rememberSaveable { mutableStateOf(initialChild) }
    val years = remember(museum.memories, childId) {
        museum.memories.filter { childId == null || it.memory.childId == childId }.groupBy { it.memory.date.year }.toSortedMap(reverseOrder()).toList()
    }
    ScreenScaffold(stringResource(R.string.room_years), onBack) { padding ->
        Column(Modifier.padding(padding)) {
            ChildChips(childId, { childId = it }, allowAll = true)
            if (years.isEmpty()) EmptyState(R.drawable.ic_calendar_month, stringResource(R.string.empty_list_title), stringResource(R.string.empty_home_text))
            LazyVerticalGrid(GridCells.Adaptive(160.dp), contentPadding = PaddingValues(ScreenPadding), horizontalArrangement = Arrangement.spacedBy(14.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                items(years, key = { it.first }) { (year, items) ->
                    MuseumCard(onClick = { go(MemoryFilter(childId = childId, year = year).route(year.toString())) }) {
                        Column {
                            MemoryCover(items.firstOrNull { it.memory.favorite && it.cover != null } ?: items.firstOrNull { it.cover != null } ?: items.first(), Modifier.fillMaxWidth().aspectRatio(1f))
                            Column(Modifier.padding(14.dp)) {
                                Text(year.toString(), style = MaterialTheme.typography.headlineMedium)
                                Text(pluralStringResource(R.plurals.memory_count, items.size, items.size), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
    }
}
