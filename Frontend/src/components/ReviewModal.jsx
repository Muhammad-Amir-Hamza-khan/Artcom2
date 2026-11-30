
import { useEffect, useState } from "react";

import {
    submitReview,
    updateReview,
    getMyProductReview
} from "../services/reviewService";

import "./ReviewModal.css";

function ReviewModal({ product, onClose, onSuccess }) {

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");

    const [existingReview, setExistingReview] = useState(null);

    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    // Check whether customer already reviewed this product
    useEffect(() => {

        const fetchMyReview = async () => {

            try {

                setLoading(true);
                setError("");

                const review = await getMyProductReview(product.id);

                if (review) {

                    setExistingReview(review);
                    setRating(review.rating);
                    setComment(review.comment);

                } else {

                    setExistingReview(null);
                    setRating(0);
                    setComment("");

                }

            } catch (err) {

                setError(err.message);

            } finally {

                setLoading(false);

            }
        };

        fetchMyReview();

    }, [product.id]);


    // Submit or update review
    const handleSubmit = async (e) => {

        e.preventDefault();

        try {

            setSubmitting(true);
            setError("");

            if (existingReview) {

                await updateReview(
                    existingReview.id,
                    rating,
                    comment
                );

            } else {

                await submitReview(
                    product.id,
                    rating,
                    comment
                );

            }

            onSuccess?.();
            onClose();

        } catch (err) {

            setError(err.message);

        } finally {

            setSubmitting(false);

        }
    };


    if (loading) {

        return (

            <div className="review-modal-overlay">

                <div className="review-modal">

                    <p>Loading review form...</p>

                </div>

            </div>

        );

    }


    return (

        <div
            className="review-modal-overlay"
            onClick={onClose}
        >

            <div
                className="review-modal"
                onClick={(e) => e.stopPropagation()}
            >

                {/* HEADER */}

                <div className="review-modal-header">

                    <div>

                        <span className="review-edit-icon">✎</span>

                        <h2>
                            {existingReview
                                ? "Edit Your Review"
                                : "Write a Review"}
                        </h2>

                    </div>

                    <button
                        className="review-close-btn"
                        onClick={onClose}
                    >
                        ×
                    </button>

                </div>


                {/* PRODUCT INFORMATION */}

                <div className="review-product-info">

                    <img
                        src={product.image_url}
                        alt={product.name}
                    />

                    <div>

                        <h3>{product.name}</h3>

                        <strong>
                            ${Number(product.price).toFixed(2)}
                        </strong>

                    </div>

                </div>


                {/* REVIEW FORM */}

                <form onSubmit={handleSubmit}>

                    <label>Your Rating <span>*</span></label>

                    <div className="modal-star-rating">

                        {[1, 2, 3, 4, 5].map((star) => (

                            <button
                                key={star}
                                type="button"
                                className={
                                    star <= rating ? "active" : ""
                                }
                                onClick={() => setRating(star)}
                            >
                                ★
                            </button>

                        ))}

                        <span>
                            {rating > 0
                                ? `${rating}.0 out of 5`
                                : "Select your rating"}
                        </span>

                    </div>


                    <label>Your Review <span>*</span></label>

                    <textarea
                        placeholder="Share your experience with this product..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        maxLength={2000}
                        required
                    />

                    <div className="modal-character-count">
                        {comment.length}/2000
                    </div>


                    {error && (
                        <p className="modal-review-error">
                            {error}
                        </p>
                    )}


                    {/* FOOTER */}

                    <div className="review-modal-footer">

                        <button
                            type="button"
                            className="modal-cancel-btn"
                            onClick={onClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="modal-submit-btn"
                            disabled={
                                submitting ||
                                rating === 0 ||
                                !comment.trim()
                            }
                        >
                            {submitting
                                ? "Saving..."
                                : existingReview
                                    ? "Update Review"
                                    : "Submit Review"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}

export default ReviewModal;
