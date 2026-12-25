package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class CompanionHomeScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val listBuilder = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("Audio Companion")
                    .addText("Play ambient driving streams via MediaSession")
                    .setBrowsable(true)
                    .setOnClickListener {
                        screenManager.push(AudioStatusScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Saved Reading List")
                    .addText("View bookmarked titles — open full web pages on phone")
                    .setBrowsable(true)
                    .setOnClickListener {
                        screenManager.push(BookmarkListScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Privacy Shield Status")
                    .addText("Strict SSL validation & tracker blocking active")
                    .build()
            )

        return ListTemplate.Builder()
            .setLoading(false)
            .setSingleList(listBuilder.build())
            .setTitle("DriveWeb Pro")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }
}
