package com.example.poetry_daily

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.poetry_daily.ui.PoemScreen
import com.example.poetry_daily.ui.theme.Poetry_dailyTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val vm: PoemViewModel = viewModel()
            val prefs by vm.prefs.collectAsState()
            val darkTheme = when (prefs.theme) {
                "light" -> false
                "dark"  -> true
                else    -> isSystemInDarkTheme()
            }
            Poetry_dailyTheme(darkTheme = darkTheme) {
                PoemScreen(vm = vm)
            }
        }
    }
}
