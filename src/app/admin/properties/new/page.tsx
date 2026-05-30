import Link from "next/link";
import { ArrowLeft, ImagePlus, MapPinned, Save } from "lucide-react";

export default function NewPropertyPage() {
  return (
    <main className="detail-shell">
      <Link className="secondary-button" href="/admin">
        <ArrowLeft size={16} aria-hidden="true" />
        관리자 목록
      </Link>

      <section className="content-section" style={{ marginTop: 18 }}>
        <p className="eyebrow">NEW PRICE POINT</p>
        <h1 className="detail-title">시세 포인트 등록</h1>
        <p className="listing-subtitle">
          현재는 폼 쉘입니다. 다음 단계에서 법정동코드, 주소 지오코딩, 실거래 매칭을
          연결합니다.
        </p>

        <form className="admin-form-grid">
          <label>
            <span>시세 포인트명</span>
            <input placeholder="예: 반포 리버센트럴 84㎡ 시세" />
          </label>
          <label>
            <span>거래 유형</span>
            <select defaultValue="sale">
              <option value="sale">매매</option>
              <option value="jeonse">전세</option>
              <option value="monthly">월세</option>
            </select>
          </label>
          <label>
            <span>주택 유형</span>
            <select defaultValue="apartment">
              <option value="apartment">아파트</option>
              <option value="officetel">오피스텔</option>
              <option value="villa">빌라</option>
              <option value="studio">원룸</option>
            </select>
          </label>
          <label>
            <span>기준 시세</span>
            <input placeholder="만원 단위" />
          </label>
          <label>
            <span>전용면적</span>
            <input placeholder="㎡" />
          </label>
          <label>
            <span>층수</span>
            <input placeholder="예: 12 / 29" />
          </label>
          <label className="form-wide">
            <span>주소</span>
            <div className="inline-field">
              <input placeholder="도로명 또는 지번 주소" />
              <button className="secondary-button" type="button">
                <MapPinned size={15} aria-hidden="true" />
                좌표 확인
              </button>
            </div>
          </label>
          <label className="form-wide">
            <span>설명</span>
            <textarea placeholder="실거래 근거, 단지 맥락, 면적별 특징을 입력하세요." />
          </label>
          <div className="upload-shell form-wide">
            <ImagePlus size={20} aria-hidden="true" />
            <strong>단지/건물 이미지 영역</strong>
            <span>다음 스프린트에서 공공/자체 이미지 저장소와 연결합니다.</span>
          </div>
          <div className="form-wide form-actions">
            <button className="secondary-button" type="button">
              임시 저장
            </button>
            <button className="primary-button" type="button">
              <Save size={15} aria-hidden="true" />
              검수 요청
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
