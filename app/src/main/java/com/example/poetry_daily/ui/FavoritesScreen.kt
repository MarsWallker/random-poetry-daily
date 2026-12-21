package com.example.poetry_daily.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.poetry_daily.data.PoemEntry

@Composable
fun FavoritesScreen(
    entries: List<PoemEntry>,
    onOpenPoem: (PoemEntry) -> Unit,
    onRemoveFavorite: (PoemEntry) -> Unit,
    modifier: Modifier = Modifier,
) {
    var pendingRemoval by remember { mutableStateOf<PoemEntry?>(null) }

    if (entries.isEmpty()) {
        Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text(
                text = "Немає вибраних",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        return
    }

    pendingRemoval?.let { poem ->
        AlertDialog(
            onDismissRequest = { pendingRemoval = null },
            text = { Text("Видалити «${poem.title}» з вибраних?") },
            confirmButton = {
                TextButton(onClick = {
                    onRemoveFavorite(poem)
                    pendingRemoval = null
                }) { Text("Видалити") }
            },
            dismissButton = {
                TextButton(onClick = { pendingRemoval = null }) { Text("Скасувати") }
            },
        )
    }

    val grouped = remember(entries) { entries.groupBy { it.author } }

    LazyColumn(modifier = modifier.fillMaxSize()) {
        grouped.forEach { (author, poems) ->
            stickyHeader(key = "h_$author") {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface),
                ) {
                    Text(
                        text = author,
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.padding(horizontal = 24.dp, vertical = 10.dp),
                    )
                    HorizontalDivider()
                }
            }
            items(poems, key = { it.tid }) { poem ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = poem.title,
                        style = MaterialTheme.typography.bodyLarge,
                        modifier = Modifier
                            .weight(1f)
                            .clickable { onOpenPoem(poem) }
                            .padding(start = 24.dp, top = 12.dp, bottom = 12.dp, end = 8.dp),
                    )
                    IconButton(onClick = { pendingRemoval = poem }) {
                        Icon(
                            imageVector = Icons.Default.Favorite,
                            contentDescription = "Видалити з вибраних",
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }
                }
                HorizontalDivider()
            }
        }
    }
}
