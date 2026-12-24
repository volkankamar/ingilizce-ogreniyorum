package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tinymuseum.app.R
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.domain.ageText
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.components.ArtFrame
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.GalleryTheme
import com.tinymuseum.app.ui.components.InfoNote
import com.tinymuseum.app.ui.components.MemoryCard
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import java.time.Period

/** Gelişim ekranı: farklı yaşlarda yapılmış iki resim yan yana. */
@Composable
fun CompareScreen(initialChild: String?, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    var childId by rememberSaveable { mutableStateOf(initialChild ?: museum.children.firstOrNull()?.id) }
    val works = remember(museum.memories, childId) {
        val photos = museum.memories.filter { it.memory.childId == childId && it.photos.isNotEmpty() }.sortedBy { it.memory.dateEpochDay }
        photos.filter { it.memory.categoryId == BuiltinCategory.DRAWINGS.id }.takeIf { it.size >= 2 } ?: photos
    }
    // Varsayılan: en eski ve en yeni çalışma.
    var first by rememberSaveable(childId) { mutableStateOf(works.firstOrNull()?.memory?.id) }
    var second by rememberSaveable(childId) { mutableStateOf(works.lastOrNull()?.memory?.id) }
    var picking by rememberSaveable { mutableIntStateOf(0) }
    val a = museum.memoryById[first]
    val b = museum.memoryById[second]

    ScreenScaffold(stringResource(R.string.compare), onBack) { padding ->
        Column(Modifier.padding(padding).fillMaxSize(), Arrangement.spacedBy(14.dp)) {
            ChildChips(childId, { childId = it })
            if (works.size < 2 || a == null || b == null) EmptyState(R.drawable.ic_compare, stringResource(R.string.empty_compare_title), stringResource(R.string.empty_compare_text))
            else {
                Row(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 12.dp), Arrangement.spacedBy(12.dp)) {
                    Side(a, Modifier.weight(1f)) { picking = 1 }
                    Side(b, Modifier.weight(1f)) { picking = 2 }
                }
                val gap = Period.between(minOf(a.memory.date, b.memory.date), maxOf(a.memory.date, b.memory.date))
                val span = listOfNotNull(
                    gap.years.takeIf { it > 0 }?.let { pluralStringResource(R.plurals.span_years, it, it) },
                    gap.months.takeIf { it > 0 }?.let { pluralStringResource(R.plurals.span_months, it, it) },
                ).joinToString(" ").ifEmpty { pluralStringResource(R.plurals.span_days, gap.days, gap.days) }
                InfoNote(stringResource(R.string.compare_gap, span), Modifier.padding(ScreenPadding), R.drawable.ic_hourglass_top)
            }
        }
    }
    if (picking != 0) ModalBottomSheet({ picking = 0 }, containerColor = MaterialTheme.colorScheme.surfaceContainer) {
        Text(stringResource(R.string.pick_work), Modifier.padding(horizontal = 20.dp), style = MaterialTheme.typography.headlineSmall)
        LazyVerticalGrid(GridCells.Adaptive(140.dp), Modifier.heightIn(max = 560.dp), contentPadding = PaddingValues(20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(museum.memories.filter { it.memory.childId == childId && it.photos.isNotEmpty() }.sortedBy { it.memory.dateEpochDay }, key = { it.memory.id }) { item ->
                MemoryCard(item, { if (picking == 1) first = item.memory.id else second = item.memory.id; picking = 0 }, showChild = false)
            }
        }
    }
}

@Composable
private fun Side(item: MemoryWithMedia, modifier: Modifier, onPick: () -> Unit) = Column(modifier.fillMaxHeight(), horizontalAlignment = Alignment.CenterHorizontally) {
    val context = LocalContext.current
    val child = LocalMuseum.current.childById[item.memory.childId]
    ArtFrame(LocalApp.current.media.resolve(item.photos.first().displayFile), GalleryTheme.PASTEL.frame, Modifier.weight(1f).fillMaxWidth().clickable(onClick = onPick), 0.55f, item.memory.title)
    Text(context.ageText(item, child) ?: item.memory.date.year.toString(), Modifier.padding(top = 10.dp), style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
    Text(item.memory.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
    Text(context.formatDate(item.memory.date), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    TextButton(onPick) { Text(stringResource(R.string.change)) }
}
