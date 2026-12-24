package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tinymuseum.app.R
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryMedia
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.MemoryRoute
import com.tinymuseum.app.ui.ViewerRoute
import com.tinymuseum.app.ui.components.ArtFrame
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.GalleryTheme
import com.tinymuseum.app.ui.components.GalleryWall
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MuseumLabel
import com.tinymuseum.app.ui.components.quoteStyle
import kotlin.math.absoluteValue

private sealed interface Hall {
    val key: String
    data class Entrance(val count: Int) : Hall { override val key = "entrance" }
    data class Year(val year: Int, val count: Int) : Hall { override val key = "year-$year" }
    data class Work(val item: MemoryWithMedia, val photo: MemoryMedia, val index: Int) : Hall { override val key = photo.id }
}

private enum class Exhibition(val label: Int) { ART(R.string.exhibit_art), ALL(R.string.exhibit_all), FAVORITES(R.string.exhibit_favorites) }

/** Sanal müze: duvarda çerçeveli eserler arasında kaydırarak dolaşma. */
@Composable
fun GalleryScreen(initialChild: String?, saveTheme: (Child, String) -> Unit, go: (Any) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val store = LocalApp.current.media
    var childId by rememberSaveable { mutableStateOf(initialChild ?: museum.children.firstOrNull()?.id) }
    val child = museum.childById[childId]
    var show by rememberSaveable { mutableStateOf(Exhibition.ART) }
    var sheet by rememberSaveable { mutableStateOf(false) }
    val theme = GalleryTheme.of(child?.galleryTheme)

    val halls = remember(museum.memories, childId, show, theme) {
        val works = museum.memories.filter { it.memory.childId == childId }.filter {
            when (show) {
                Exhibition.ART -> it.memory.categoryId in BuiltinCategory.ARTWORK
                Exhibition.ALL -> true
                Exhibition.FAVORITES -> it.memory.favorite
            }
        }.flatMap { item -> item.photos.mapIndexed { i, photo -> Hall.Work(item, photo, i) } }
        buildList {
            if (works.isNotEmpty()) add(Hall.Entrance(works.size))
            if (theme == GalleryTheme.YEARLY) works.groupBy { it.item.memory.date.year }.forEach { (year, items) -> add(Hall.Year(year, items.size)); addAll(items) }
            else addAll(works)
        }
    }
    val pager = rememberPagerState { halls.size }
    LaunchedEffect(childId, show) { pager.scrollToPage(0) }
    val here = halls.getOrNull(pager.currentPage)
    val year = when (here) { is Hall.Work -> here.item.memory.date.year.toString(); is Hall.Year -> here.year.toString(); else -> null }

    Box(Modifier.fillMaxSize()) {
        GalleryWall(theme, child, Modifier.fillMaxSize(), year)
        if (halls.isEmpty()) Box(Modifier.fillMaxSize().padding(horizontal = 24.dp), Alignment.Center) {
            Box(Modifier.background(MaterialTheme.colorScheme.surface, MaterialTheme.shapes.large)) {
                EmptyState(R.drawable.ic_palette, stringResource(R.string.empty_gallery_title), stringResource(if (show == Exhibition.ART) R.string.empty_gallery_art else R.string.empty_gallery_text)) {
                    Button({ go(MemoryEditRoute(childId = childId, categoryId = if (show == Exhibition.ART) BuiltinCategory.DRAWINGS.id else null)) }) { Text(stringResource(R.string.add_memory)) }
                }
            }
        }
        HorizontalPager(pager, Modifier.fillMaxSize(), key = { halls[it].key }, beyondViewportPageCount = 1) { page ->
            val offset = (pager.currentPage - page) + pager.currentPageOffsetFraction
            Box(
                Modifier.fillMaxSize().graphicsLayer {
                    // Yan duvara doğru hafif perspektif: üç boyutlu motor olmadan derinlik hissi.
                    rotationY = (offset * 14f).coerceIn(-28f, 28f)
                    cameraDistance = 14f * density
                    val s = 1f - 0.12f * offset.absoluteValue.coerceAtMost(1f)
                    scaleX = s; scaleY = s
                },
            ) {
                when (val hall = halls[page]) {
                    is Hall.Entrance -> Panel(child?.name.orEmpty(), stringResource(R.string.gallery_entrance), pluralStringResource(R.plurals.work_count, hall.count, hall.count), theme.onWall)
                    is Hall.Year -> Panel(hall.year.toString(), stringResource(R.string.gallery_year), pluralStringResource(R.plurals.work_count, hall.count, hall.count), theme.onWall)
                    is Hall.Work -> WorkOnWall(hall, child, theme, store.resolve(hall.photo.displayFile), { go(ViewerRoute(hall.item.memory.id, hall.index)) }, { go(MemoryRoute(hall.item.memory.id)) })
                }
            }
        }
        Column(Modifier.systemBarsPadding().fillMaxWidth().padding(top = 4.dp)) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 10.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                RoundButton(R.drawable.ic_arrow_back, stringResource(R.string.back), onBack)
                if (here is Hall.Work) Text(
                    "${halls.take(pager.currentPage + 1).count { it is Hall.Work }} / ${halls.count { it is Hall.Work }}",
                    Modifier.background(Color(0x99FFFFFF), CircleShape).padding(horizontal = 14.dp, vertical = 6.dp), color = Color(0xFF2B241D), style = MaterialTheme.typography.labelLarge,
                )
                RoundButton(R.drawable.ic_tune, stringResource(R.string.gallery_options)) { sheet = true }
            }
        }
    }

    if (sheet) ModalBottomSheet({ sheet = false }, containerColor = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.padding(bottom = 32.dp), Arrangement.spacedBy(12.dp)) {
            ChildChips(childId, { childId = it })
            Text(stringResource(R.string.exhibition), Modifier.padding(horizontal = 20.dp), style = MaterialTheme.typography.titleSmall)
            LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(Exhibition.entries) { FilterChip(show == it, { show = it }, { Text(stringResource(it.label)) }) }
            }
            Text(stringResource(R.string.field_theme), Modifier.padding(horizontal = 20.dp), style = MaterialTheme.typography.titleSmall)
            LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                items(GalleryTheme.entries) { t ->
                    Column(
                        Modifier.width(116.dp).clip(MaterialTheme.shapes.medium).clickable { child?.let { saveTheme(it, t.name) } }
                            .background(if (t == theme) MaterialTheme.colorScheme.primaryContainer else Color.Transparent).padding(8.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(Modifier.size(100.dp, 120.dp).clip(MaterialTheme.shapes.small), Alignment.Center) {
                            GalleryWall(t, child, Modifier.fillMaxSize())
                            Box(Modifier.size(46.dp, 58.dp).background(t.frame.color).padding(if (t.frame.ornate) 7.dp else 4.dp).background(t.frame.matColor).padding(6.dp).background(com.tinymuseum.app.ui.theme.ChildPalette.of(child?.color).main))
                        }
                        Text(stringResource(t.label), Modifier.padding(top = 6.dp).height(34.dp), style = MaterialTheme.typography.labelMedium, textAlign = TextAlign.Center)
                    }
                }
            }
        }
    }
}

@Composable
private fun RoundButton(icon: Int, label: String, onClick: () -> Unit) = IconButton(onClick) {
    Box(Modifier.size(42.dp).background(Color(0xB3FFFFFF), CircleShape), Alignment.Center) { Ic(icon, label, tint = Color(0xFF2B241D)) }
}

@Composable
private fun Panel(title: String, above: String, below: String, color: Color) = Column(
    Modifier.fillMaxSize().padding(horizontal = 32.dp).padding(bottom = 120.dp), Arrangement.Center, Alignment.CenterHorizontally,
) {
    Text(above, style = quoteStyle(), color = color, textAlign = TextAlign.Center)
    Text(title, Modifier.padding(vertical = 10.dp), style = MaterialTheme.typography.displayLarge, color = color, textAlign = TextAlign.Center)
    Box(Modifier.size(64.dp, 2.dp).background(color.copy(alpha = 0.6f)))
    Text(below, Modifier.padding(top = 14.dp), style = MaterialTheme.typography.titleMedium, color = color)
    Text(stringResource(R.string.gallery_swipe), Modifier.padding(top = 28.dp), style = MaterialTheme.typography.bodyMedium, color = color.copy(alpha = 0.8f))
}

@Composable
private fun WorkOnWall(work: Hall.Work, child: Child?, theme: GalleryTheme, file: java.io.File, onArt: () -> Unit, onLabel: () -> Unit) = BoxWithConstraints(Modifier.fillMaxSize().systemBarsPadding()) {
    val title = work.item.memory.title
    if (maxWidth > maxHeight) Row(Modifier.fillMaxSize().padding(horizontal = 56.dp, vertical = 12.dp), Arrangement.spacedBy(28.dp), Alignment.CenterVertically) {
        ArtFrame(file, theme.frame, Modifier.weight(1.5f).fillMaxHeight(), 0.8f, title, onArt)
        MuseumLabel(work.item, child, Modifier.weight(1f), onLabel)
    } else {
    val matScale = if (maxWidth > 600.dp) 1.5f else 1f
    Column(Modifier.fillMaxSize().padding(horizontal = 26.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Spacer(Modifier.height(64.dp))
        ArtFrame(file, theme.frame, Modifier.weight(1f).fillMaxWidth(), matScale, title, onArt)
        Spacer(Modifier.height(26.dp))
        MuseumLabel(work.item, child, Modifier, onLabel)
        Spacer(Modifier.height(34.dp))
    }
    }
}
