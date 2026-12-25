package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.Pane
import androidx.car.app.model.PaneTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class AudioStatusScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val pane = Pane.Builder()
            .addRow(
                Row.Builder()
                    .setTitle("Media3 Audio Service")
                    .addText("Use the Android Auto Media app for full steering-wheel controls.")
                    .build()
            )
            .addRow(
                Row.Builder()
                    .setTitle("Driving Safety")
                    .addText("Video playback stays locked on the front dashboard while moving.")
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setTitle("Back")
                    .setOnClickListener { screenManager.pop() }
                    .build()
            )
            .build()

        return PaneTemplate.Builder(pane)
            .setTitle("Audio Companion")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
