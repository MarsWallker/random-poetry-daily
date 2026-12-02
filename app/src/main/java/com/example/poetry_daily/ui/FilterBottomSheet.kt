package com.example.poetry_daily.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.Switch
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
import com.example.poetry_daily.data.AuthorYears
import com.example.poetry_daily.data.FilterState

private const val YEAR_MIN = 1621f
private const val YEAR_MAX = 1987f

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FilterBottomSheet(
    filterState: FilterState,
    allAuthorNames: List<String>,
    authorYears: Map<String, AuthorYears>,
    onApply: (FilterState) -> Unit,
    onDismiss: () -> Unit,
) {
    var excluded by remember { mutableStateOf(filterState.excludedAuthors) }
    var yearEnabled by remember { mutableStateOf(filterState.yearFilterEnabled) }
    var yearRange by remember {
        mutableStateOf(filterState.birthYearMin.toFloat()..filterState.birthYearMax.toFloat())
    }
    var query by remember { mutableStateOf("") }

    val filtered = remember(query, allAuthorNames) {
        if (query.isBlank()) allAuthorNames
        else allAuthorNames.filter { it.contains(query.trim(), ignoreCase = true) }
    }

    ModalBottomSheet(onDismissRequest = {
        onApply(FilterState(excluded, yearEnabled, yearRange.start.toInt(), yearRange.endInclusive.toInt()))
        onDismiss()
    }) {
        Column {
            // ── Header ────────────────────────────────────────────────────────
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Фільтр", style = MaterialTheme.typography.titleLarge)
                TextButton(onClick = {
                    excluded = emptySet()
                    yearEnabled = false
                    yearRange = YEAR_MIN..YEAR_MAX
                    query = ""
                }) { Text("Скинути") }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))

            // ── Year range ────────────────────────────────────────────────────
            Column(modifier = Modifier.padding(horizontal = 24.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Рік народження автора", style = MaterialTheme.typography.labelLarge)
                    Switch(checked = yearEnabled, onCheckedChange = { yearEnabled = it })
                }
                if (yearEnabled) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${yearRange.start.toInt()} – ${yearRange.endInclusive.toInt()}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    RangeSlider(
                        value = yearRange,
                        onValueChange = { yearRange = it },
                        valueRange = YEAR_MIN..YEAR_MAX,
                        steps = 0,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))

            // ── Author list ────────────────────────────────────────────────────
            Column(modifier = Modifier.padding(horizontal = 24.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Автори", style = MaterialTheme.typography.labelLarge)
                    if (excluded.isNotEmpty()) {
                        Text(
                            text = "Виключено: ${excluded.size}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error,
                        )
                    }
                }
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = { Text("Пошук автора…") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            Spacer(Modifier.height(4.dp))

            LazyColumn(modifier = Modifier.fillMaxWidth()) {
                items(filtered, key = { it }) { name ->
                    val included = name !in excluded
                    val years = authorYears[name]
                    val yearLabel = when {
                        years?.born != null && years.died != null -> "${years.born}–${years.died}"
                        years?.born != null -> "н. ${years.born}"
                        else -> null
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                excluded = if (included) excluded + name else excluded - name
                            }
                            .padding(horizontal = 24.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(
                            checked = included,
                            onCheckedChange = {
                                excluded = if (it) excluded - name else excluded + name
                            },
                        )
                        Spacer(Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(text = name, style = MaterialTheme.typography.bodyMedium)
                            if (yearLabel != null) {
                                Text(
                                    text = yearLabel,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(32.dp)) }
            }
        }
    }
}
