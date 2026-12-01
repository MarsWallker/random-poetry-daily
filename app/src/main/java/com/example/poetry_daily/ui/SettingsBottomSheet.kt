package com.example.poetry_daily.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.poetry_daily.data.UserPrefs

private val fontSizes = listOf(14, 16, 20, 24)
private val themes = listOf("system" to "Системна", "light" to "Світла", "dark" to "Темна")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsBottomSheet(
    prefs: UserPrefs,
    onFontSize: (Int) -> Unit,
    onTheme: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 48.dp),
        ) {
            Text("Розмір тексту", style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.height(8.dp))
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                fontSizes.forEachIndexed { idx, size ->
                    SegmentedButton(
                        selected = prefs.fontSize == size,
                        onClick = { onFontSize(size) },
                        shape = SegmentedButtonDefaults.itemShape(index = idx, count = fontSizes.size),
                        icon = {},
                    ) {
                        Text("А", fontSize = size.sp)
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
            Text("Тема", style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.height(8.dp))
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                themes.forEachIndexed { idx, (theme, label) ->
                    SegmentedButton(
                        selected = prefs.theme == theme,
                        onClick = { onTheme(theme) },
                        shape = SegmentedButtonDefaults.itemShape(index = idx, count = themes.size),
                        icon = {},
                    ) {
                        Text(label)
                    }
                }
            }
        }
    }
}
