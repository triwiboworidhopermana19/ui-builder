<main id="product-unavailable" class="export-page" hidden>
  <h1>Product unavailable</h1>
  <a href="{{home}}">Back to store</a>
</main>
<noscript>
  <p>Enable JavaScript to view product details. <a href="{{home}}">Back to store</a></p>
</noscript>

<template id="product-page-template">
  <main id="main-content" class="export-page" tabindex="-1" data-static-export data-export-project="{{project}}">
    <article class="product-page" data-product-page>
      <header class="product-page-top">
        <div class="product-page-actions">
          <a class="product-toolbar-button" aria-label="Back to store" data-product-link="store">
            {{backIcon}}
            <span class="product-action-full">Back to store</span>
            <span class="product-action-short">Back</span>
          </a>
          <button type="button" class="product-toolbar-button" data-share-product aria-label="Share product">
            {{shareIcon}}
            <span class="product-action-full">Share product</span>
            <span class="product-action-short">Share</span>
          </button>
          <div class="product-page-bag">
            <template data-product-slot="bag"></template>
          </div>
        </div>
        <nav aria-label="Breadcrumb" class="product-breadcrumb">
          <ol>
            <li>
              <a class="product-text-link" data-product-link="store" data-product-text="storeName"></a>
            </li>
            <li data-product-optional="category">
              {{chevron}}
              <a class="product-text-link" data-product-link="category" data-product-text="category"></a>
            </li>
            <li aria-current="page">{{chevron}}<span data-product-text="name"></span></li>
          </ol>
        </nav>
      </header>

      {{shareDialog}}

      <div class="product-page-grid">
        <div class="product-showcase">
          <div class="export-product-gallery-pane" data-product-gallery>
            <img class="export-product-photo" data-product-photo alt="">
            <div class="product-thumbnails" role="group" aria-label="Product images">
              <template data-thumbnail-template>
                <button type="button"><img alt="" loading="lazy"></button>
              </template>
            </div>
          </div>
          <div class="export-product-info">
            <header class="product-intro">
              <p class="product-category-label" data-product-optional="category" data-product-text="category"></p>
              <h1 class="product-detail-title" data-product-text="name"></h1>
              <a href="#product-reviews-heading" class="product-text-link product-rating-link" data-review-jump data-product-optional="rating">
                <span class="review-stars" aria-hidden="true">★</span>
                <span data-product-text="rating"></span>
              </a>
              <p class="product-detail-price" data-sku-price data-product-optional="price" data-product-text="price"></p>
            </header>
            <template data-product-slot="description"></template>
            <section class="product-meta-section" data-product-optional="maker">
              <span class="product-maker-initial" aria-hidden="true" data-product-text="makerInitial"></span>
              <div>
                <h2>Made by</h2>
                <p data-product-text="maker"></p>
              </div>
            </section>
            <section class="product-delivery-section">
              <h2>Delivery</h2>
              <p data-product-text="delivery"></p>
            </section>
          </div>
        </div>

        <aside class="product-order-rail export-product-order" aria-label="Purchase options" data-product-purchase>
          <section class="product-purchase-panel">
            <h2>Order this item</h2>
            <div class="product-purchase-row">
              <div class="product-stepper" role="group" aria-label="Quantity">
                <button type="button" aria-label="Decrease quantity" data-product-decrease disabled>−</button>
                <output aria-label="Selected quantity">1</output>
                <button type="button" aria-label="Increase quantity" data-product-increase disabled>+</button>
              </div>
              <span data-product-text="stock"></span>
            </div>
            <div class="product-purchase-row product-purchase-subtotal">
              <span>Subtotal</span><strong data-product-text="subtotal"></strong>
            </div>
            <template data-product-slot="purchaseAction"></template>
            <button type="button" class="product-secondary-action" data-cart-buy disabled>Buy now</button>
            <p class="product-payment-note" data-cart-status aria-live="polite" data-product-text="payment"></p>
          </section>
        </aside>

        <section class="product-feedback" aria-labelledby="product-reviews-heading" data-default-reviews>
          <h2 id="product-reviews-heading" tabindex="-1">Customer reviews</h2>
          <p class="product-reviews-empty">No reviews yet.</p>
        </section>
      </div>

      <section class="product-related" aria-labelledby="related-products-heading" data-related-products>
        <div class="export-related-heading">
          <h2 id="related-products-heading">More from the store</h2>
          <a class="product-text-link" data-product-link="collection">View collection</a>
        </div>
        <div class="product-related-grid">
          <template data-related-template>
            <a class="product-related-card">
              <figure><img alt="" loading="lazy"></figure>
              <strong></strong>
              <span class="muted small" data-sku-price></span>
            </a>
          </template>
        </div>
      </section>
    </article>
    <template data-product-slot="footer"></template>
  </main>
</template>

{{sections}}
