package asia.meetin.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    if (getBridge() != null && getBridge().getWebView() != null) {
      WebView webView = getBridge().getWebView();
      webView.setVerticalScrollBarEnabled(true);
      webView.setHorizontalScrollBarEnabled(false);
      webView.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
      webView.setNestedScrollingEnabled(true);
    }
  }
}
