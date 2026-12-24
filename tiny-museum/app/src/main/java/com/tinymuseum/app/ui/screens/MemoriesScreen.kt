package com.tinymuseum.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.tinymuseum.app.R
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.domain.MemoryFilter
import com.tinymuseum.app.domain.SchoolStage
import com.tinymuseum.app.domain.ageAt
import com.tinymuseum.app.domain.monthName
import com.tinymuseum.app.domain.stageName
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.CompareRoute
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoriesRoute
import com.tinymuseum.app.ui.MemoryRoute
import com.tinymuseum.app.ui.MuseumViewModel
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.DateField
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MemoryCard
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.fieldColors
import com.tinymuseum.app.ui.decodeFilter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.YearMonth

/** Süzgeç ve çoklu seçim; ekran döndürülse ya da uygulama kapansa da korunur. */
class MemoriesViewModel(private val handle: SavedStateHandle, route: MemoriesRoute) : ViewModel() {
    private val _filter = MutableStateFlow(handle.get<String>("current")?.let { Json.decodeFromString(MemoryFilter.serializer(), it) } ?: route.decodeFilter())
    val filter: StateFlow<MemoryFilter> = _filter.asStateFlow()
    private val _selected = MutableStateFlow<Set<String>>(emptySet())
    val selected: StateFlow<Set<String>> = _selected.asStateFlow()

    fun update(change: (MemoryFilter) -> MemoryFilter) {
        _filter.value = change(_filter.value)
        handle["current"] = Json.encodeToString(MemoryFilter.serializer(), _filter.value)
        clearSelection()
    }

    fun toggle(id: String) { _selected.value = _selected.value.let { if (id in it) it - id else it + id } }
    fun select(ids: Collection<String>) { _selected.value = ids.toSet() }
    fun clearSelection() { _selected.value = emptySet() }
}

/** Zaman yolculuğu, arama, favoriler ve koleksiyonlar aynı ekranın farklı süzgeçleridir. */
@Composable
fun MemoriesScreen(route: MemoriesRoute, model: MemoriesViewModel, museumModel: MuseumViewModel, go: (Any) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val filter by model.filter.collectAsStateWithLifecycle()
    val selected by model.selected.collectAsStateWithLifecycle()
    val selecting = selected.isNotEmpty()
    var sheet by remember { mutableStateOf(false) }
    var moving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var searching by rememberSaveable { mutableStateOf(route.search) }
    val shown = remember(museum, filter) {
        filter.apply(museum.memories, museum.childById) { id -> museum.categoryById[id]?.displayName(context::getString).orEmpty() }
    }
    val months = remember(shown) { shown.groupBy { YearMonth.from(it.memory.date) }.toList() }
    BackHandler(selecting) { model.clearSelection() }

    ScreenScaffold(
        if (selecting) stringResource(R.string.selected_count, selected.size) else route.title ?: stringResource(if (route.search) R.string.search else R.string.room_time),
        if (selecting) model::clearSelection else onBack,
        backIcon = if (selecting) R.drawable.ic_close else R.drawable.ic_arrow_back,
        actions = {
            if (selecting) IconButton({ model.select(shown.map { it.memory.id }) }) { Ic(R.drawable.ic_select_all, stringResource(R.string.select_all)) }
            else {
                if (!route.search) IconButton({ searching = !searching; if (!searching) model.update { it.copy(query = "") } }) { Ic(if (searching) R.drawable.ic_close else R.drawable.ic_search, stringResource(R.string.search)) }
                IconButton({ sheet = true }) {
                    BadgedBox({ if (filter.activeCount > 0) Badge { Text(filter.activeCount.toString()) } }) { Ic(R.drawable.ic_tune, stringResource(R.string.filter)) }
                }
            }
        },
        bottomBar = {
            if (selecting) Surface(color = MaterialTheme.colorScheme.surfaceContainerHigh) {
                Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(vertical = 6.dp), Arrangement.SpaceEvenly) {
                    val allFavorite = selected.all { museum.memoryById[it]?.memory?.favorite == true }
                    BarAction(if (allFavorite) R.drawable.ic_favorite_fill else R.drawable.ic_favorite, stringResource(R.string.favorite)) { museumModel.setFavorite(selected, !allFavorite); model.clearSelection() }
                    BarAction(R.drawable.ic_drive_file_move, stringResource(R.string.move)) { moving = true }
                    BarAction(R.drawable.ic_auto_stories, stringResource(R.string.book_short)) {
                        val ids = selected.toList()
                        go(BookRoute(museum.memoryById[ids.first()]?.memory?.childId, memoryIds = ids))
                    }
                    BarAction(R.drawable.ic_delete, stringResource(R.string.delete)) { deleting = true }
                }
            }
        },
    ) { padding ->
        Column(Modifier.padding(padding)) {
            if (searching) {
                val focus = remember { FocusRequester() }
                LaunchedEffect(Unit) { if (filter.query.isEmpty()) runCatching { focus.requestFocus() } }
                OutlinedTextField(
                    filter.query, { v -> model.update { it.copy(query = v) } }, Modifier.fillMaxWidth().padding(horizontal = ScreenPadding).focusRequester(focus).testTag("search"),
                    placeholder = { Text(stringResource(R.string.search_hint)) }, leadingIcon = { Ic(R.drawable.ic_search) }, singleLine = true, shape = CircleShape, colors = fieldColors(),
                    trailingIcon = { if (filter.query.isNotEmpty()) IconButton({ model.update { it.copy(query = "") } }) { Ic(R.drawable.ic_close, stringResource(R.string.clear)) } },
                )
            }
            ChildChips(filter.childId, { id -> model.update { it.copy(childId = id, age = null) } }, allowAll = true)
            ActiveFilters(filter, model)
            if (route.title == null && filter.activeCount - (if (filter.childId != null) 1 else 0) == 0 && filter.query.isEmpty()) Journeys(filter, model) { go(CompareRoute(filter.childId)) }

            if (shown.isEmpty()) EmptyState(R.drawable.ic_search, stringResource(R.string.empty_list_title), stringResource(if (museum.memories.isEmpty()) R.string.empty_home_text else R.string.empty_list_text))
            LazyVerticalGrid(
                GridCells.Adaptive(152.dp), Modifier.fillMaxSize(), contentPadding = PaddingValues(start = ScreenPadding, end = ScreenPadding, bottom = 40.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                months.forEachIndexed { i, (month, items) ->
                    if (i == 0 || months[i - 1].first.year != month.year) item(key = "y${month.year}", span = { GridItemSpan(maxLineSpan) }) {
                        Text(month.year.toString(), Modifier.padding(top = 14.dp), style = MaterialTheme.typography.displayMedium, color = MaterialTheme.colorScheme.primary)
                    }
                    item(key = "m$month", span = { GridItemSpan(maxLineSpan) }) {
                        Row(Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(9.dp).background(MaterialTheme.colorScheme.primary, CircleShape))
                            Spacer(Modifier.width(10.dp))
                            Text(context.monthName(month.monthValue), style = MaterialTheme.typography.titleLarge)
                            Text("  ${items.size}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    items(items, key = { it.memory.id }) { item ->
                        val id = item.memory.id
                        MemoryCard(item, { if (selecting) model.toggle(id) else go(MemoryRoute(id)) }, Modifier.animateItem(), if (selecting) id in selected else null, { model.toggle(id) }, showChild = filter.childId == null)
                    }
                }
            }
        }
    }

    if (sheet) FilterSheet(filter, model) { sheet = false }
    if (deleting) ConfirmDialog(pluralStringResource(R.plurals.delete_many_title, selected.size, selected.size), stringResource(R.string.delete_text), stringResource(R.string.delete), { deleting = false }) {
        museumModel.deleteMemories(selected); model.clearSelection()
    }
    if (moving) AlertDialog(
        { moving = false }, confirmButton = { TextButton({ moving = false }) { Text(stringResource(R.string.cancel)) } },
        title = { Text(stringResource(R.string.move_title), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                museum.categories.forEach { c ->
                    TextButton({ museumModel.move(selected, c.id); model.clearSelection(); moving = false }, Modifier.fillMaxWidth()) {
                        Ic(c.iconRes()); Text("  " + c.displayName(context::getString), Modifier.weight(1f))
                    }
                }
            }
        },
    )
}

@Composable
private fun BarAction(icon: Int, label: String, onClick: () -> Unit) = TextButton(onClick) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) { Ic(icon); Text(label, style = MaterialTheme.typography.labelSmall) }
}

/** "5 yaşındaki çizimlerim" gibi, mevcut anılardan üretilen hazır yolculuklar. */
@Composable
private fun Journeys(filter: MemoryFilter, model: MemoriesViewModel, onCompare: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val pool = remember(museum, filter.childId) { museum.memories.filter { filter.childId == null || it.memory.childId == filter.childId } }
    val ages = remember(pool) { pool.filter { it.memory.categoryId == BuiltinCategory.DRAWINGS.id }.mapNotNull { it.ageAt(museum.childById[it.memory.childId])?.years }.distinct().sorted() }
    val stages = remember(pool) { SchoolStage.entries.drop(1).filter { s -> pool.any { it.memory.schoolStage == s.name } } }
    val firsts = pool.any { it.memory.categoryId == BuiltinCategory.FIRSTS.id }
    val sports = pool.any { it.memory.categoryId == BuiltinCategory.SPORTS.id }
    if (pool.isEmpty()) return
    Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = ScreenPadding), Arrangement.spacedBy(8.dp)) {
        SuggestionChip(onCompare, { Text(stringResource(R.string.compare)) }, icon = { Ic(R.drawable.ic_compare, modifier = Modifier.size(18.dp)) })
        ages.forEach { age -> SuggestionChip({ model.update { it.copy(age = age, categoryIds = setOf(BuiltinCategory.DRAWINGS.id)) } }, { Text(stringResource(R.string.journey_drawings, age)) }) }
        stages.forEach { s -> SuggestionChip({ model.update { it.copy(stage = s) } }, { Text(stringResource(R.string.journey_stage, context.stageName(s))) }) }
        if (firsts) SuggestionChip({ model.update { it.copy(categoryIds = setOf(BuiltinCategory.FIRSTS.id)) } }, { Text(stringResource(R.string.cat_firsts)) })
        if (sports) SuggestionChip({ model.update { it.copy(categoryIds = setOf(BuiltinCategory.SPORTS.id)) } }, { Text(stringResource(R.string.cat_sports)) })
    }
}

@Composable
private fun ActiveFilters(filter: MemoryFilter, model: MemoriesViewModel) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val chips = buildList<Pair<String, (MemoryFilter) -> MemoryFilter>> {
        filter.categoryIds.forEach { id -> add((museum.categoryById[id]?.displayName(context::getString) ?: id) to { it.copy(categoryIds = it.categoryIds - id) }) }
        filter.year?.let { v -> add(v.toString() to { it.copy(year = null) }) }
        filter.month?.let { v -> add(context.monthName(v) to { it.copy(month = null) }) }
        filter.age?.let { v -> add(pluralStringResource(R.plurals.age_years, v, v) to { it.copy(age = null) }) }
        filter.stage?.let { v -> add(context.stageName(v) to { it.copy(stage = null) }) }
        if (filter.fromEpochDay != null || filter.toEpochDay != null) add(stringResource(R.string.date_range) to { it.copy(fromEpochDay = null, toEpochDay = null) })
        if (filter.favoritesOnly) add(stringResource(R.string.room_favorites) to { it.copy(favoritesOnly = false) })
    }
    if (chips.isNotEmpty()) LazyRow(contentPadding = PaddingValues(horizontal = ScreenPadding), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(chips) { (label, clear) -> FilterChip(true, { model.update(clear) }, { Text(label) }, trailingIcon = { Ic(R.drawable.ic_close, stringResource(R.string.remove), Modifier.size(16.dp)) }) }
    }
}

@Composable
private fun FilterSheet(filter: MemoryFilter, model: MemoriesViewModel, onClose: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val years = remember(museum.memories) { museum.memories.map { it.memory.date.year }.distinct() }
    val ages = remember(museum) { museum.memories.mapNotNull { it.ageAt(museum.childById[it.memory.childId])?.years }.distinct().sorted() }

    ModalBottomSheet(onClose, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, bottom = 32.dp), Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.filter), Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium)
                TextButton({ model.update { MemoryFilter(query = it.query) } }) { Text(stringResource(R.string.clear)) }
            }
            FilterChip(filter.favoritesOnly, { model.update { it.copy(favoritesOnly = !it.favoritesOnly) } }, { Text(stringResource(R.string.only_favorites)) }, leadingIcon = { Ic(R.drawable.ic_favorite, modifier = Modifier.size(18.dp)) })
            Group(R.string.year, years, filter.year, { it.toString() }) { v -> model.update { it.copy(year = v) } }
            Group(R.string.month, (1..12).toList(), filter.month, { context.monthName(it) }) { v -> model.update { it.copy(month = v) } }
            Group(R.string.age, ages, filter.age, { it.toString() }) { v -> model.update { it.copy(age = v) } }
            Group(R.string.field_stage, SchoolStage.entries.drop(1), filter.stage, { context.stageName(it) }) { v -> model.update { it.copy(stage = v) } }
            Text(stringResource(R.string.field_category), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                museum.categories.forEach { c ->
                    val on = c.id in filter.categoryIds
                    FilterChip(on, { model.update { it.copy(categoryIds = if (on) it.categoryIds - c.id else it.categoryIds + c.id) } }, { Text(c.displayName(context::getString)) })
                }
            }
            Text(stringResource(R.string.date_range), style = MaterialTheme.typography.titleSmall)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                DateField(filter.fromEpochDay?.let(LocalDate::ofEpochDay), { d -> model.update { it.copy(fromEpochDay = d.toEpochDay()) } }, stringResource(R.string.from), Modifier.weight(1f), max = filter.toEpochDay?.let(LocalDate::ofEpochDay))
                DateField(filter.toEpochDay?.let(LocalDate::ofEpochDay), { d -> model.update { it.copy(toEpochDay = d.toEpochDay()) } }, stringResource(R.string.to), Modifier.weight(1f), min = filter.fromEpochDay?.let(LocalDate::ofEpochDay))
            }
            Button(onClose, Modifier.fillMaxWidth()) { Text(stringResource(R.string.show_results)) }
        }
    }
}

@Composable
private fun <T> Group(title: Int, options: List<T>, selected: T?, label: (T) -> String, onSelect: (T?) -> Unit) {
    if (options.isEmpty()) return
    Text(stringResource(title), style = MaterialTheme.typography.titleSmall)
    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { items(options) { FilterChip(it == selected, { onSelect(if (it == selected) null else it) }, { Text(label(it)) }) } }
}
