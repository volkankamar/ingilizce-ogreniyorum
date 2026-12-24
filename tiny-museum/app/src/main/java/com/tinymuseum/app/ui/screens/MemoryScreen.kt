package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tinymuseum.app.R
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.domain.SchoolStage
import com.tinymuseum.app.domain.ageText
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.domain.stageName
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.ViewerRoute
import com.tinymuseum.app.ui.categoryName
import com.tinymuseum.app.ui.components.AudioPlayer
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MediaThumb
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.components.quoteStyle
import com.tinymuseum.app.ui.theme.childTint

@Composable
fun MemoryScreen(id: String, go: (Any) -> Unit, onFavorite: (MemoryWithMedia) -> Unit, onDelete: (String) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val store = LocalApp.current.media
    val item = museum.memoryById[id]
    if (item == null) { LaunchedEffect(Unit) { onBack() }; return }
    val m = item.memory
    val child = museum.childById[m.childId]
    val tint = childTint(child?.color)
    val visuals = item.media.filter { it.kind != MediaKind.AUDIO }
    var menu by remember { mutableStateOf(false) }
    var confirm by remember { mutableStateOf(false) }

    ScreenScaffold(
        child?.name.orEmpty(), onBack,
        actions = {
            IconButton({ onFavorite(item) }) {
                Ic(if (m.favorite) R.drawable.ic_favorite_fill else R.drawable.ic_favorite, stringResource(if (m.favorite) R.string.remove_favorite else R.string.add_favorite), tint = if (m.favorite) Color(0xFFC0574C) else LocalContentColor.current)
            }
            IconButton({ go(MemoryEditRoute(id)) }) { Ic(R.drawable.ic_edit, stringResource(R.string.edit)) }
            Box {
                IconButton({ menu = true }) { Ic(R.drawable.ic_more_vert, stringResource(R.string.more)) }
                DropdownMenu(menu, { menu = false }) {
                    DropdownMenuItem({ Text(stringResource(R.string.room_book)) }, { menu = false; go(BookRoute(m.childId, memoryIds = listOf(id))) }, leadingIcon = { Ic(R.drawable.ic_auto_stories) })
                    DropdownMenuItem({ Text(stringResource(R.string.delete)) }, { menu = false; confirm = true }, leadingIcon = { Ic(R.drawable.ic_delete) })
                }
            }
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            if (visuals.isNotEmpty()) {
                val pager = rememberPagerState { visuals.size }
                HorizontalPager(pager, Modifier.fillMaxWidth().height(380.dp), pageSpacing = 12.dp, key = { visuals[it].id }) { i ->
                    MediaThumb(
                        visuals[i].displayFile, visuals[i].kind,
                        Modifier.fillMaxSize().clickable(onClickLabel = stringResource(R.string.full_screen)) { go(ViewerRoute(id, i)) },
                        description = m.title, scale = androidx.compose.ui.layout.ContentScale.Fit,
                    )
                }
                if (visuals.size > 1) Row(Modifier.padding(top = 10.dp), Arrangement.spacedBy(6.dp)) {
                    repeat(visuals.size.coerceAtMost(20)) { i -> Box(Modifier.size(7.dp).clip(CircleShape).background(if (i == pager.currentPage) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)) }
                }
            }
            Column(Modifier.padding(ScreenPadding).formWidth(), Arrangement.spacedBy(16.dp)) {
                Text(m.title, style = MaterialTheme.typography.displaySmall)
                Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                    child?.let { ChildAvatar(it, 44.dp) }
                    Column {
                        Text(listOfNotNull(context.formatDate(m.date), context.ageText(item, child)).joinToString("  ·  "), style = MaterialTheme.typography.titleSmall)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Ic(museum.categoryById[m.categoryId]?.iconRes() ?: R.drawable.ic_folder, modifier = Modifier.size(16.dp), tint = tint.strong)
                            Text(" " + categoryName(m.categoryId), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        val stage = SchoolStage.valueOf(m.schoolStage).takeIf { it != SchoolStage.NONE }?.let { context.stageName(it) }
                        listOfNotNull(stage, m.school.ifBlank { null }).takeIf { it.isNotEmpty() }?.let {
                            Text(it.joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
                if (m.childWords.isNotBlank()) Box(Modifier.fillMaxWidth().background(tint.soft, MaterialTheme.shapes.large).padding(20.dp), Alignment.Center) {
                    Text("“${m.childWords}”", style = quoteStyle(), color = tint.strong, textAlign = TextAlign.Center)
                }
                if (m.description.isNotBlank()) Text(m.description, style = MaterialTheme.typography.bodyLarge)
                item.media.filter { it.kind == MediaKind.AUDIO }.forEach { AudioPlayer(store.resolve(it.file), it.durationMs) }
                if (m.parentNote.isNotBlank()) Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.large).padding(18.dp), Arrangement.spacedBy(6.dp)) {
                    Text(stringResource(R.string.field_parent_note), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Text(m.parentNote, style = MaterialTheme.typography.bodyLarge)
                }
            }
        }
    }
    if (confirm) ConfirmDialog(stringResource(R.string.delete_title), stringResource(R.string.delete_text), stringResource(R.string.delete), { confirm = false }) { onDelete(id); onBack() }
}
