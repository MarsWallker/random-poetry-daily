package com.example.poetry_daily

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.example.poetry_daily.ui.PoemScreen
import com.example.poetry_daily.ui.theme.Poetry_dailyTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            Poetry_dailyTheme {
                PoemScreen()
            }
        }
    }
}
