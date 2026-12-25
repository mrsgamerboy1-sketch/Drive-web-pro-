package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.CarToast
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class BookmarkListScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val list = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("Android Auto Guidelines")
                    .addText("Tap while parked to open on phone")
                    .setOnClickListener {
                        CarToast.makeText(
                            carContext,
                            "Open DriveWeb Pro on your phone or rear display to view full webpages.",
                            CarToast.LENGTH_SHORT
                        ).show()
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Saved Reading Queue")
                    .addText("Synced from Room BookmarkDao on the device")
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(list)
            .setTitle("Saved Reading List")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
