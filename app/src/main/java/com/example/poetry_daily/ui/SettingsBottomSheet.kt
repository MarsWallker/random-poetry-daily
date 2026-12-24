package com.example.poetry_daily.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.example.poetry_daily.data.UserPrefs
import java.io.File

private val fontSizes = listOf(14, 16, 20, 24)

private val bgColors = listOf(
    "#faf3e0" to "Крем",
    "#e8f0ee" to "Туман",
    "#f0ebf8" to "Лаванда",
    "#f2ece4" to "Пергамент",
    "#0d1b2a" to "Північ",
    "#1e3a2f" to "Ліс",
    "#1f1308" to "Сепія",
    "#1c2333" to "Сланець",
)

private fun readableColorFor(bgHex: String): Color {
    val color = Color(android.graphics.Color.parseColor(bgHex))
    return if (color.luminance() > 0.179f) Color(0xFF1C1B1F) else Color(0xFFE6E1E5)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsBottomSheet(
    prefs: UserPrefs,
    onFontSize: (Int) -> Unit,
    onBgNone: () -> Unit,
    onBgColor: (String) -> Unit,
    onBgPhoto: () -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetBg: Color? = remember(prefs.bgType, prefs.bgColor) {
        if (prefs.bgType == "color" && prefs.bgColor.isNotEmpty())
            Color(android.graphics.Color.parseColor(prefs.bgColor))
        else null
    }
    val sheetContent: Color? = remember(prefs.bgType, prefs.bgColor) {
        if (prefs.bgType == "color" && prefs.bgColor.isNotEmpty())
            readableColorFor(prefs.bgColor)
        else null
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = sheetBg ?: MaterialTheme.colorScheme.surface,
        contentColor = sheetContent ?: MaterialTheme.colorScheme.onSurface,
    ) {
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
            Text("Тло", style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // None swatch
                val noneSelected = prefs.bgType == "none"
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .border(
                            width = if (noneSelected) 3.dp else 1.dp,
                            color = if (noneSelected) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.outline,
                            shape = CircleShape,
                        )
                        .clickable { onBgNone() },
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Default.Close,
                        contentDescription = "Без тла",
                        modifier = Modifier.size(18.dp),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                // Color swatches
                bgColors.forEach { (hex, name) ->
                    val isSelected = prefs.bgType == "color" && prefs.bgColor == hex
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(CircleShape)
                            .background(Color(android.graphics.Color.parseColor(hex)))
                            .border(
                                width = if (isSelected) 3.dp else 1.dp,
                                color = if (isSelected) MaterialTheme.colorScheme.primary
                                        else MaterialTheme.colorScheme.outline,
                                shape = CircleShape,
                            )
                            .clickable { onBgColor(hex) },
                    )
                }

                // Photo swatch
                val photoSelected = prefs.bgType == "photo"
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .border(
                            width = if (photoSelected) 3.dp else 1.dp,
                            color = if (photoSelected) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.outline,
                            shape = CircleShape,
                        )
                        .clickable { onBgPhoto() },
                    contentAlignment = Alignment.Center,
                ) {
                    if (photoSelected && prefs.bgPhotoPath.isNotEmpty()) {
                        AsyncImage(
                            model = File(prefs.bgPhotoPath),
                            contentDescription = "Поточне тло",
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape),
                        )
                    } else {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .background(MaterialTheme.colorScheme.surfaceVariant),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Default.PhotoCamera,
                                contentDescription = "Обрати фото",
                                modifier = Modifier.size(18.dp),
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
        }
    }
}
