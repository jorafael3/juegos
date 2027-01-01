package com.rosca.futbol;

import android.os.Bundle;
import android.os.SystemClock;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final long SPLASH_MAX_MS = 4000;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        // El logo se queda hasta que el juego cargue, con un tope por si algo falla
        final long start = SystemClock.uptimeMillis();
        splash.setKeepOnScreenCondition(
            () -> bridge != null && bridge.getWebView().getProgress() < 100 && SystemClock.uptimeMillis() - start < SPLASH_MAX_MS
        );

        // El juego (app.js) decide a dónde volver; si ya está en el inicio, la app pasa a segundo plano
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge == null) {
                    finish();
                    return;
                }
                bridge.getWebView().evaluateJavascript("appBack()", handled -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
    }
}
