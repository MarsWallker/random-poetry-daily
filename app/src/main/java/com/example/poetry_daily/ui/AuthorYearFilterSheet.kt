package com.example.poetry_daily.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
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

private const val AUTHOR_YEAR_MIN = 1621f
private const val AUTHOR_YEAR_MAX = 1987f

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthorYearFilterSheet(
    enabled: Boolean,
    yearMin: Int,
    yearMax: Int,
    onApply: (enabled: Boolean, min: Int, max: Int) -> Unit,
    onDismiss: () -> Unit,
) {
    var yearEnabled by remember { mutableStateOf(enabled) }
    var yearRange by remember { mutableStateOf(yearMin.toFloat()..yearMax.toFloat()) }

    ModalBottomSheet(onDismissRequest = {
        onApply(yearEnabled, yearRange.start.toInt(), yearRange.endInclusive.toInt())
        onDismiss()
    }) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Фільтр", style = MaterialTheme.typography.titleLarge)
                TextButton(onClick = {
                    yearEnabled = false
                    yearRange = AUTHOR_YEAR_MIN..AUTHOR_YEAR_MAX
                }) { Text("Скинути") }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))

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
                        valueRange = AUTHOR_YEAR_MIN..AUTHOR_YEAR_MAX,
                        steps = 0,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}
